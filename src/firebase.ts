/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Firebase Auth + Firestore SDK initialization, connection check, RBAC, and structured error handling.
 */

import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { LICENSE_INFO } from './data/licenseInfo';
import type {
  ClassNameOption,
  StudyForm,
  SubmissionRecord,
  TeacherRubricScores,
  UserProfile,
} from './types/diagnostic';
import {
  calculateTeacherTotals,
  clampInt,
  convertRawTo12Point,
  createEmptyRubric,
  getTimerMinutesForStudyForm,
  gradeClosedAnswers,
  normalizeClassName,
  normalizeStudyForm,
  sanitizeAnswers,
  sanitizeRubric,
} from './utils/scoring';

const app = initializeApp(firebaseConfig);
const rawDatabaseId = (firebaseConfig as { firestoreDatabaseId?: unknown }).firestoreDatabaseId;
const configuredDatabaseId = typeof rawDatabaseId === 'string' ? rawDatabaseId.trim() : '';

function createFirestoreInstance() {
  try {
    return configuredDatabaseId
      ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, configuredDatabaseId)
      : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    return configuredDatabaseId ? getFirestore(app, configuredDatabaseId) : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function describeFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Недостатньо прав доступу для виконання операції в базі даних. Переконайтеся, що ви увійшли через підтверджений обліковий запис Google або збережіть резервну JSON-копію.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return 'Немає стабільного з’єднання з хмарним сервером. Ваші відповіді збережено локально — скористайтеся кнопкою «Завантажити резервну копію (JSON)» або повторіть спробу пізніше.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Тимчасово вичерпано денний ліміт запитів до хмарної бази даних. Будь ласка, завантажте резервну JSON-копію та передайте її вчителю.';
  }
  if (lower.includes('unauthenticated')) {
    return 'Сесія авторизації завершилася. Увійдіть повторно через Google або завантажте резервну JSON-копію.';
  }
  if (lower.includes('popup-closed-by-user') || lower.includes('cancelled-popup-request')) {
    return 'Вікно входу Google було закрито до завершення авторизації.';
  }
  return 'Не вдалося виконати операцію з хмарною базою. Ваші дані збережено локально — ви можете завантажити резервну JSON-копію.';
}

export function isTeacherAdmin(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.toLowerCase() === LICENSE_INFO.adminEmail.toLowerCase();
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// Startup Firestore connection validation per Firebase skill
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on non-existent test/connection doc means server IS reachable
    return true;
  }
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawClass = typeof data.className === 'string' ? data.className : '';
    return {
      uid: String(data.uid || uid),
      email: String(data.email || ''),
      fullName: String(data.fullName || ''),
      className: normalizeClassName(rawClass),
      studyForm: normalizeStudyForm(data.studyForm, undefined, rawClass),
      note: String(data.note || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(profile: {
  uid: string;
  email: string;
  fullName: string;
  className: ClassNameOption;
  studyForm: StudyForm;
}): Promise<void> {
  const path = `users/${profile.uid}`;
  const docRef = doc(db, 'users', profile.uid);
  const fullName = profile.fullName.trim().slice(0, 140);
  const className = normalizeClassName(profile.className);
  const studyForm = normalizeStudyForm(profile.studyForm);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        fullName,
        className,
        studyForm,
        note: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid: profile.uid,
        email: profile.email.trim().slice(0, 160),
        fullName,
        className,
        studyForm,
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadStudentSubmission(uid: string): Promise<SubmissionRecord | null> {
  const path = `submissions/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'submissions', uid));
    if (!snap.exists()) return null;
    return snap.data() as SubmissionRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Idempotent single-attempt submission: checks getDoc first so duplicate clicks
 * or a second browser tab return the existing record instead of failing with PERMISSION_DENIED.
 */
export async function submitStudentWork(record: SubmissionRecord): Promise<{
  record: SubmissionRecord;
  alreadySubmitted: boolean;
}> {
  const uid = auth.currentUser?.uid || record.uid;
  const path = `submissions/${uid}`;
  const docRef = doc(db, 'submissions', uid);
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      return {
        record: existingSnap.data() as SubmissionRecord,
        alreadySubmitted: true,
      };
    }

    const variantNum = Number(record.variantId);
    const variantId = ([1, 2, 3, 4, 5].includes(variantNum) ? variantNum : 1) as SubmissionRecord['variantId'];
    const studyForm = normalizeStudyForm(record.studyForm, record.timerMinutes, record.className);
    const timerMinutes: 45 | 60 = getTimerMinutesForStudyForm(studyForm);
    const cleanAnswers = sanitizeAnswers(record.answers);
    const auto = gradeClosedAnswers(variantId, cleanAnswers);
    const conv = convertRawTo12Point(auto.total);
    const zeroRubric = createEmptyRubric();
    const submittedAt = (record.submittedAt || new Date().toISOString()).slice(0, 40);
    const email = (auth.currentUser?.email || record.email || '').trim().slice(0, 160);
    const fullName = (record.fullName || '').trim().slice(0, 140) || 'Учень';
    const className = normalizeClassName(record.className);

    const cleanIntegrity = {
      variantCode: String(record.integrity?.variantCode || '').slice(0, 32),
      pledgeAcceptedAt: String(record.integrity?.pledgeAcceptedAt || '').slice(0, 40),
      theoryLockedDuringExam: Boolean(record.integrity?.theoryLockedDuringExam),
      pasteAttempts: clampInt(Number(record.integrity?.pasteAttempts ?? 0), 0, 999),
      tabSwitches: clampInt(Number(record.integrity?.tabSwitches ?? 0), 0, 999),
      awaySeconds: clampInt(Number(record.integrity?.awaySeconds ?? 0), 0, 86400),
    };

    const normalizedRecord: SubmissionRecord = {
      uid,
      email,
      fullName,
      className,
      studyForm,
      note: '',
      variantId,
      timerMinutes,
      oopNoTimer: false,
      answers: cleanAnswers,
      autoSummary: {
        gr1: auto.gr1,
        gr2: auto.gr2,
        gr3: auto.gr3,
        totalAuto: auto.total,
      },
      integrity: cleanIntegrity,
      status: 'submitted',
      rubricMarks: zeroRubric,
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

    const payload = {
      ...normalizedRecord,
      serverSubmittedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload);
    return { record: normalizedRecord, alreadySubmitted: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAllSubmissions(): Promise<SubmissionRecord[]> {
  const path = 'submissions';
  try {
    const q = query(
      collection(db, 'submissions'),
      orderBy('serverSubmittedAt', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubmissionRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTeacherGrade(
  submission: SubmissionRecord,
  rubricInput: TeacherRubricScores,
  teacherComment: string
): Promise<SubmissionRecord> {
  const path = `submissions/${submission.uid}`;
  const totals = calculateTeacherTotals(submission.autoSummary, rubricInput);
  const gradedAt = new Date().toISOString();
  const cleanComment = teacherComment.slice(0, 2000);

  try {
    await updateDoc(doc(db, 'submissions', submission.uid), {
      status: 'graded',
      rubricMarks: totals.rubric,
      openPoints: totals.openPoints,
      finalRaw: totals.finalRaw,
      finalGrade: totals.finalGrade,
      finalLevel: totals.finalLevel,
      gr1Total: totals.gr1Total,
      gr2Total: totals.gr2Total,
      gr3Total: totals.gr3Total,
      teacherComment: cleanComment,
      gradedAt,
      serverUpdatedAt: serverTimestamp(),
    });

    return {
      ...submission,
      status: 'graded',
      rubricMarks: totals.rubric,
      openPoints: totals.openPoints,
      finalRaw: totals.finalRaw,
      finalGrade: totals.finalGrade,
      finalLevel: totals.finalLevel,
      gr1Total: totals.gr1Total,
      gr2Total: totals.gr2Total,
      gr3Total: totals.gr3Total,
      teacherComment: cleanComment,
      gradedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function importBackupSubmission(
  submission: SubmissionRecord
): Promise<'imported' | 'duplicate'> {
  const path = `submissions/${submission.uid}`;
  const docRef = doc(db, 'submissions', submission.uid);
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      return 'duplicate';
    }

    const variantNum = Number(submission.variantId);
    const variantId = ([1, 2, 3, 4, 5].includes(variantNum) ? variantNum : 1) as SubmissionRecord['variantId'];
    const timerNum = Number(submission.timerMinutes);
    const timerMinutes: 0 | 45 | 60 = timerNum === 60 ? 60 : timerNum === 0 ? 0 : 45;
    const cleanAnswers = sanitizeAnswers(submission.answers);
    const auto = gradeClosedAnswers(variantId, cleanAnswers);
    const totals = calculateTeacherTotals(
      { gr1: auto.gr1, gr2: auto.gr2, gr3: auto.gr3, totalAuto: auto.total },
      sanitizeRubric(submission.rubricMarks)
    );

    const payload = {
      uid: submission.uid,
      email: (submission.email || 'offline@student.local').trim().slice(0, 160),
      fullName: (submission.fullName || 'Учень').trim().slice(0, 140) || 'Учень',
      className: (submission.className || '9-А').trim().slice(0, 120) || '9-А',
      studyForm: normalizeStudyForm(submission.studyForm, timerMinutes, submission.className),
      note: (submission.note || '').trim().slice(0, 300),
      variantId,
      timerMinutes,
      oopNoTimer: timerMinutes === 0,
      answers: cleanAnswers,
      autoSummary: {
        gr1: auto.gr1,
        gr2: auto.gr2,
        gr3: auto.gr3,
        totalAuto: auto.total,
      },
      integrity: {
        variantCode: String(submission.integrity?.variantCode || '').slice(0, 32),
        pledgeAcceptedAt: String(submission.integrity?.pledgeAcceptedAt || '').slice(0, 40),
        theoryLockedDuringExam: Boolean(submission.integrity?.theoryLockedDuringExam),
        pasteAttempts: clampInt(Number(submission.integrity?.pasteAttempts ?? 0), 0, 999),
        tabSwitches: clampInt(Number(submission.integrity?.tabSwitches ?? 0), 0, 999),
        awaySeconds: clampInt(Number(submission.integrity?.awaySeconds ?? 0), 0, 86400),
      },
      status: submission.status === 'graded' ? 'graded' : 'submitted',
      rubricMarks: totals.rubric,
      openPoints: totals.openPoints,
      finalRaw: totals.finalRaw,
      finalGrade: totals.finalGrade,
      finalLevel: totals.finalLevel,
      gr1Total: totals.gr1Total,
      gr2Total: totals.gr2Total,
      gr3Total: totals.gr3Total,
      teacherComment: (submission.teacherComment || '').slice(0, 2000),
      importNote: (submission.importNote || '').slice(0, 300),
      submittedAt: (submission.submittedAt || new Date().toISOString()).slice(0, 40),
      ...(submission.gradedAt ? { gradedAt: submission.gradedAt.slice(0, 40) } : {}),
      serverSubmittedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload);
    return 'imported';
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSubmissionAttempt(uid: string): Promise<void> {
  const path = `submissions/${uid}`;
  try {
    await deleteDoc(doc(db, 'submissions', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
