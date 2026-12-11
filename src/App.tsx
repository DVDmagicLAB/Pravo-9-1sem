/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArchiveMode } from './components/ArchiveMode';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamSheet } from './components/ExamSheet';
import { IntegrityPledgeModal } from './components/IntegrityPledgeModal';
import { StartScreen, type SavedDraftPreview } from './components/StartScreen';
import { StudentResultView } from './components/StudentResultView';
import { TeacherPanel } from './components/TeacherPanel';
import { TheoryStudio } from './components/TheoryStudio';
import { TopBar } from './components/TopBar';
import { LICENSE_INFO } from './data/licenseInfo';
import {
  auth,
  describeFirestoreError,
  isTeacherAdmin,
  loadStudentSubmission,
  loadUserProfile,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  submitStudentWork,
  testConnection,
} from './firebase';
import type {
  ClassNameOption,
  ExamAnswers,
  ExamTextScale,
  IracAnswer,
  MatchLetter,
  McqLetter,
  StudentStep,
  StudyForm,
  SubmissionRecord,
  TfValue,
  VariantId,
} from './types/diagnostic';
import { computeVariantCode, pickRandomVariant } from './utils/prng';
import {
  buildBackupJsonPayload,
  convertRawTo12Point,
  countAnsweredTasks,
  createEmptyAnswers,
  createEmptyRubric,
  getTimerMinutesForStudyForm,
  gradeClosedAnswers,
  normalizeClassName,
  normalizeStudyForm,
} from './utils/scoring';

const THEME_KEY = 'pravo9_theme_v2';
const SCALE_KEY = 'pravo9_text_scale_v2';
const LAST_LOCAL_RESULT_KEY = 'pravo9_last_local_result_v2';

function draftKeyFor(uid: string): string {
  return `pravo9_draft_v2_${uid}`;
}

interface StoredDraft {
  seedUid: string;
  studentName: string;
  classNameValue: ClassNameOption;
  studyForm: StudyForm;
  variantId: VariantId;
  timerMinutes: 45 | 60;
  secondsLeft: number;
  pledgeAcceptedAt: string;
  pasteAttempts: number;
  tabSwitches: number;
  awaySeconds: number;
  answers: ExamAnswers;
  updatedAt: string;
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function AppContent() {
  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const [isArchiveMode, setIsArchiveMode] = useState(
    () => initialParams.get('mode') === 'archive'
  );

  // Theme (Light Educational default, Graphite-Gold Dark optional)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Adaptive exam typography scale (А- / А / А+)
  const [textScale, setTextScale] = useState<ExamTextScale>(() => {
    const saved = localStorage.getItem(SCALE_KEY);
    return saved === 'sm' || saved === 'lg' ? saved : 'md';
  });

  const handleChangeTextScale = (scale: ExamTextScale) => {
    setTextScale(scale);
    localStorage.setItem(SCALE_KEY, scale);
  };

  // Auth readiness & role-based access
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'student' | 'teacher'>('student');

  // Role-based hiding of Teacher tab (Blueprint §2.2)
  const canAccessTeacherTab = !user || isTeacherAdmin(user);
  useEffect(() => {
    if (!canAccessTeacherTab && activeTab === 'teacher') {
      setActiveTab('student');
    }
  }, [canAccessTeacherTab, activeTab]);

  // Student workflow state
  const [studentStep, setStudentStep] = useState<StudentStep>(1);
  const [offlineMode, setOfflineMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [classNameValue, setClassNameValue] = useState<ClassNameOption>('9-А');
  const [studyForm, setStudyForm] = useState<StudyForm>('Змішана');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Automatic fixed timer derived strictly from studyForm
  const timerMinutes: 45 | 60 = getTimerMinutesForStudyForm(studyForm);

  // Active exam state
  const [showPledgeModal, setShowPledgeModal] = useState(false);
  const [examLocked, setExamLocked] = useState(false);
  const [activeVariantId, setActiveVariantId] = useState<VariantId>(1);
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [pledgeAcceptedAt, setPledgeAcceptedAt] = useState('');
  const [pasteAttempts, setPasteAttempts] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [awaySeconds, setAwaySeconds] = useState(0);
  const [answers, setAnswers] = useState<ExamAnswers>(() => createEmptyAnswers());

  // Submission & Result state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cloudSubmission, setCloudSubmission] = useState<SubmissionRecord | null>(null);
  const [localResult, setLocalResult] = useState<SubmissionRecord | null>(() => {
    try {
      const raw = localStorage.getItem(LAST_LOCAL_RESULT_KEY);
      return raw ? (JSON.parse(raw) as SubmissionRecord) : null;
    } catch {
      return null;
    }
  });

  const activeSeedUid = user?.uid || 'local_offline_student';
  const activeSubmission = user ? cloudSubmission : localResult;

  // Saved draft inspection
  const [savedDraft, setSavedDraft] = useState<SavedDraftPreview | null>(null);

  const refreshSavedDraftPreview = useCallback((uid: string) => {
    try {
      const raw = localStorage.getItem(draftKeyFor(uid));
      if (!raw) {
        setSavedDraft(null);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<StoredDraft>;
      const stats = countAnsweredTasks(parsed.answers || createEmptyAnswers());
      const draftClass = normalizeClassName(parsed.classNameValue);
      const draftForm = normalizeStudyForm(parsed.studyForm, parsed.timerMinutes, parsed.classNameValue);
      setSavedDraft({
        studentName: parsed.studentName || 'Учень',
        classNameValue: draftClass,
        studyForm: draftForm,
        variantId: ([1, 2, 3, 4, 5].includes(Number(parsed.variantId)) ? Number(parsed.variantId) : 1) as VariantId,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        answeredCount: stats.answeredCount,
      });
    } catch {
      setSavedDraft(null);
    }
  }, []);

  // Boot connection check + Auth subscription
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setOfflineMode(false);
        setFullName((prev) => prev || firebaseUser.displayName || '');
        refreshSavedDraftPreview(firebaseUser.uid);
        try {
          const [prof, sub] = await Promise.all([
            loadUserProfile(firebaseUser.uid),
            loadStudentSubmission(firebaseUser.uid),
          ]);
          if (prof) {
            setFullName(prof.fullName);
            setClassNameValue(prof.className);
            setStudyForm(prof.studyForm);
          }
          if (sub) {
            setCloudSubmission(sub);
          } else {
            setCloudSubmission(null);
          }
          setAuthError(null);
        } catch (err) {
          console.error('Failed to hydrate user data:', err);
          setAuthError(describeFirestoreError(err));
        }
      } else {
        setCloudSubmission(null);
        refreshSavedDraftPreview('local_offline_student');
      }
    });
    return unsub;
  }, [refreshSavedDraftPreview]);

  // ?autostart=1 support for quick test inspection
  useEffect(() => {
    if (initialParams.get('autostart') === '1' && !isArchiveMode) {
      setOfflineMode(true);
      setFullName('Коваленко Софія Олегівна');
      setClassNameValue('9-А');
      setStudyForm('Змішана');
      setActiveVariantId(1);
      setSecondsLeft(45 * 60);
      setPledgeAcceptedAt(new Date().toISOString());
      setExamLocked(true);
      setStudentStep(3);
    }
  }, [initialParams, isArchiveMode]);

  // Persist active exam draft to localStorage
  useEffect(() => {
    if (!examLocked || studentStep !== 3) return;
    const draft: StoredDraft = {
      seedUid: activeSeedUid,
      studentName: fullName,
      classNameValue,
      studyForm,
      variantId: activeVariantId,
      timerMinutes,
      secondsLeft,
      pledgeAcceptedAt,
      pasteAttempts,
      tabSwitches,
      awaySeconds,
      answers,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(draftKeyFor(activeSeedUid), JSON.stringify(draft));
  }, [
    examLocked,
    studentStep,
    activeSeedUid,
    fullName,
    classNameValue,
    studyForm,
    activeVariantId,
    timerMinutes,
    secondsLeft,
    pledgeAcceptedAt,
    pasteAttempts,
    tabSwitches,
    awaySeconds,
    answers,
  ]);

  // Countdown timer during Step 3
  useEffect(() => {
    if (studentStep !== 3 || !examLocked) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [studentStep, examLocked, timerMinutes]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(describeFirestoreError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutUser();
      setExamLocked(false);
      setStudentStep(1);
      setActiveTab('student');
    } finally {
      setAuthLoading(false);
    }
  };

  const validateAndSaveProfile = async (): Promise<boolean> => {
    setValidationError(null);
    if (!user && !offlineMode) {
      setValidationError(
        'Увійдіть через Google або позначте «Автономний режим (без Google)» для роботи з вивантаженням JSON.'
      );
      return false;
    }
    if (fullName.trim().length < 2) {
      setValidationError('Будь ласка, введіть прізвище та ім’я учня (мінімум 2 символи).');
      return false;
    }

    if (user) {
      setSavingProfile(true);
      try {
        await saveUserProfile({
          uid: user.uid,
          email: user.email || '',
          fullName: fullName.trim(),
          className: classNameValue,
          studyForm,
        });
      } catch (err) {
        setValidationError(describeFirestoreError(err));
        setSavingProfile(false);
        return false;
      } finally {
        setSavingProfile(false);
      }
    }
    return true;
  };

  const handleRequestStartExam = async () => {
    const ok = await validateAndSaveProfile();
    if (!ok) return;
    setActiveVariantId(pickRandomVariant());
    setShowPledgeModal(true);
  };

  const handleConfirmPledge = () => {
    setShowPledgeModal(false);
    setPledgeAcceptedAt(new Date().toISOString());
    setSecondsLeft(timerMinutes * 60);
    setAnswers(createEmptyAnswers());
    setPasteAttempts(0);
    setTabSwitches(0);
    setAwaySeconds(0);
    setSubmitError(null);
    setExamLocked(true);
    setStudentStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumeDraft = () => {
    try {
      const raw = localStorage.getItem(draftKeyFor(activeSeedUid));
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<StoredDraft>;
      const restoredClass = normalizeClassName(d.classNameValue);
      const restoredForm = normalizeStudyForm(d.studyForm, d.timerMinutes, d.classNameValue);
      const restoredTimer = getTimerMinutesForStudyForm(restoredForm);
      const restoredVariant = ([1, 2, 3, 4, 5].includes(Number(d.variantId))
        ? Number(d.variantId)
        : 1) as VariantId;
      setFullName(d.studentName || '');
      setClassNameValue(restoredClass);
      setStudyForm(restoredForm);
      setActiveVariantId(restoredVariant);
      setSecondsLeft(
        typeof d.secondsLeft === 'number' && d.secondsLeft > 0
          ? Math.min(d.secondsLeft, restoredTimer * 60)
          : restoredTimer * 60
      );
      setPledgeAcceptedAt(d.pledgeAcceptedAt || new Date().toISOString());
      setPasteAttempts(d.pasteAttempts || 0);
      setTabSwitches(d.tabSwitches || 0);
      setAwaySeconds(d.awaySeconds || 0);
      setAnswers(d.answers || createEmptyAnswers());
      setExamLocked(true);
      setStudentStep(3);
    } catch {
      setSavedDraft(null);
    }
  };

  const handleClearDraft = () => {
    localStorage.removeItem(draftKeyFor(activeSeedUid));
    setSavedDraft(null);
  };

  const buildCurrentSubmissionRecord = (): SubmissionRecord => {
    const auto = gradeClosedAnswers(activeVariantId, answers);
    const conv = convertRawTo12Point(auto.total);
    const submittedAt = new Date().toISOString();
    return {
      uid: user ? user.uid : `offline_${Date.now()}`,
      email: user?.email || 'offline@student.local',
      fullName: fullName.trim() || 'Учень',
      className: classNameValue,
      studyForm,
      note: '',
      variantId: activeVariantId,
      timerMinutes,
      oopNoTimer: false,
      answers,
      autoSummary: {
        gr1: auto.gr1,
        gr2: auto.gr2,
        gr3: auto.gr3,
        totalAuto: auto.total,
      },
      integrity: {
        variantCode: computeVariantCode(activeSeedUid, activeVariantId),
        pledgeAcceptedAt,
        theoryLockedDuringExam: true,
        pasteAttempts,
        tabSwitches,
        awaySeconds,
      },
      status: 'submitted',
      rubricMarks: createEmptyRubric(),
      openPoints: 0,
      finalRaw: auto.total,
      finalGrade: conv.grade,
      finalLevel: conv.level,
      gr1Total: auto.gr1,
      gr2Total: auto.gr2,
      gr3Total: auto.gr3,
      teacherComment: '',
      importNote: '',
      submittedAt,
    };
  };

  const handleDownloadBackupJson = (overrideRecord?: SubmissionRecord) => {
    const rec = overrideRecord || buildCurrentSubmissionRecord();
    const payload = buildBackupJsonPayload(
      rec,
      user ? 'cloud-backup' : 'offline-student'
    );
    const safeName = rec.fullName.replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9]+/g, '_');
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`rezerv_Pravo9_V${rec.variantId}_${safeName}_${dateTag}.json`, payload);
  };

  const handleSubmitExam = async () => {
    setSubmitting(true);
    setSubmitError(null);
    const record = buildCurrentSubmissionRecord();

    if (user) {
      try {
        const res = await submitStudentWork(record);
        setCloudSubmission(res.record);
        localStorage.setItem(LAST_LOCAL_RESULT_KEY, JSON.stringify(res.record));
        localStorage.removeItem(draftKeyFor(activeSeedUid));
        setSavedDraft(null);
        setExamLocked(false);
        setStudentStep(4);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setSubmitError(describeFirestoreError(err));
      } finally {
        setSubmitting(false);
      }
    } else {
      // Autonomous offline mode
      setLocalResult(record);
      localStorage.setItem(LAST_LOCAL_RESULT_KEY, JSON.stringify(record));
      localStorage.removeItem(draftKeyFor(activeSeedUid));
      setSavedDraft(null);
      setExamLocked(false);
      setStudentStep(4);
      setSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (studentStep === 3 && examLocked && timerMinutes > 0 && secondsLeft === 0 && !submitting) {
      void handleSubmitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, studentStep, examLocked, timerMinutes]);

  const handleUpdateMcq = (n: number, val: McqLetter) => {
    setAnswers((prev) => ({ ...prev, mcq: { ...prev.mcq, [String(n)]: val } }));
  };

  const handleUpdateTf = (n: number, val: TfValue) => {
    setAnswers((prev) => ({ ...prev, tf: { ...prev.tf, [String(n)]: val } }));
  };

  const handleUpdateMatch = (n: number, row: number, val: MatchLetter | '') => {
    setAnswers((prev) => {
      const current = { ...(prev.matching[String(n)] || {}) };
      if (!val) {
        delete current[String(row)];
      } else {
        current[String(row)] = val;
      }
      return { ...prev, matching: { ...prev.matching, [String(n)]: current } };
    });
  };

  const handleUpdateIrac = (field: keyof IracAnswer, val: string) => {
    setAnswers((prev) => ({ ...prev, irac: { ...prev.irac, [field]: val } }));
  };

  const handleUpdateOpen = (val: string) => {
    setAnswers((prev) => ({ ...prev, open: val }));
  };

  const handleLogAway = useCallback((secs: number) => {
    setTabSwitches((prev) => prev + 1);
    setAwaySeconds((prev) => prev + secs);
  }, []);

  const handleNavigateStep = (step: StudentStep) => {
    if (examLocked && step !== 3) return;
    if (step === 4 && !activeSubmission) return;
    setStudentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const existingStatus: 'none' | 'submitted' | 'graded' =
    user && cloudSubmission ? cloudSubmission.status : 'none';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7FB] dark:bg-[#0E1116] text-[#0F172A] dark:text-[#F3F4F6]">
      <TopBar
        user={user}
        activeTab={activeTab}
        canAccessTeacherTab={canAccessTeacherTab}
        onSelectTab={(tab) => {
          if (examLocked && tab !== 'student') return;
          setActiveTab(tab);
        }}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        authLoading={authLoading || !authReady}
        studentStep={studentStep}
        examLocked={examLocked}
        onNavigateStep={handleNavigateStep}
        hasResult={Boolean(activeSubmission)}
        theme={theme}
        onToggleTheme={setTheme}
        isArchiveMode={isArchiveMode}
        onExitArchive={() => {
          setIsArchiveMode(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          window.history.replaceState({}, '', url.toString());
        }}
      />

      <main className="flex-1">
        {isArchiveMode ? (
          <ArchiveMode lastLocalSubmission={localResult || cloudSubmission} />
        ) : activeTab === 'teacher' && canAccessTeacherTab ? (
          <TeacherPanel
            user={user}
            authLoading={authLoading}
            onSignIn={() => void handleSignIn()}
            onOpenArchiveMode={() => {
              setIsArchiveMode(true);
              const url = new URL(window.location.href);
              url.searchParams.set('mode', 'archive');
              window.history.replaceState({}, '', url.toString());
            }}
          />
        ) : (
          <>
            {studentStep === 1 && (
              <StartScreen
                user={user}
                authLoading={authLoading}
                authError={authError}
                onSignIn={() => void handleSignIn()}
                offlineMode={offlineMode}
                onToggleOfflineMode={(val) => {
                  setOfflineMode(val);
                  setValidationError(null);
                }}
                fullName={fullName}
                onFullNameChange={setFullName}
                classNameValue={classNameValue}
                onClassNameChange={setClassNameValue}
                studyForm={studyForm}
                onStudyFormChange={setStudyForm}
                timerMinutes={timerMinutes}
                validationError={validationError}
                savingProfile={savingProfile}
                savedDraft={savedDraft}
                onResumeDraft={handleResumeDraft}
                onClearDraft={handleClearDraft}
                onStartExam={() => void handleRequestStartExam()}
                onOpenTheory={() => {
                  setStudentStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                existingSubmissionStatus={existingStatus}
                onViewExistingResult={() => {
                  setStudentStep(4);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {studentStep === 2 && (
              <TheoryStudio
                canStartExam={existingStatus === 'none'}
                onBackToStart={() => setStudentStep(1)}
                onStartExam={() => {
                  if ((user || offlineMode) && fullName.trim().length >= 2) {
                    void handleRequestStartExam();
                  } else {
                    setStudentStep(1);
                  }
                }}
              />
            )}

            {studentStep === 3 && (
              <ExamSheet
                seedUid={activeSeedUid}
                studentName={fullName.trim() || 'Учень'}
                classNameValue={classNameValue}
                studyForm={studyForm}
                variantId={activeVariantId}
                variantCode={computeVariantCode(activeSeedUid, activeVariantId)}
                timerMinutes={timerMinutes}
                secondsLeft={secondsLeft}
                answers={answers}
                textScale={textScale}
                onChangeTextScale={handleChangeTextScale}
                onUpdateMcq={handleUpdateMcq}
                onUpdateTf={handleUpdateTf}
                onUpdateMatch={handleUpdateMatch}
                onUpdateIrac={handleUpdateIrac}
                onUpdateOpen={handleUpdateOpen}
                onPasteBlocked={() => setPasteAttempts((prev) => prev + 1)}
                onLogAwayPeriod={handleLogAway}
                onDownloadBackupJson={() => handleDownloadBackupJson()}
                onSubmitWork={handleSubmitExam}
                submitting={submitting}
                submitError={submitError}
              />
            )}

            {studentStep === 4 && activeSubmission && (
              <StudentResultView
                submission={activeSubmission}
                isOfflineResult={!user}
                onDownloadJson={() => handleDownloadBackupJson(activeSubmission)}
                onOpenTheory={() => setStudentStep(2)}
                onStartNewOffline={
                  !user
                    ? () => {
                        setLocalResult(null);
                        localStorage.removeItem(LAST_LOCAL_RESULT_KEY);
                        setStudentStep(1);
                      }
                    : undefined
                }
              />
            )}
          </>
        )}
      </main>

      {showPledgeModal && (
        <IntegrityPledgeModal
          studentName={fullName.trim()}
          classNameValue={classNameValue}
          studyForm={studyForm}
          variantId={activeVariantId}
          timerMinutes={timerMinutes}
          onConfirm={handleConfirmPledge}
          onCancel={() => setShowPledgeModal(false)}
        />
      )}

      {/* Quiet Copyright Footer (Blueprint §1) */}
      <footer className="no-print border-t border-slate-200 dark:border-[#2B3440] bg-white/60 dark:bg-[#161B22]/60 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-[#9CA3AF]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{LICENSE_INFO.shortFooterNotice}</span>
          <span>{LICENSE_INFO.normativeRef}</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
