/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Чиста логіка оцінювання (48 -> 12 балів, паритет ГР1/ГР2/ГР3 по 16 б.),
 * чесних 0 балів для порожнього бланку, автоматичного таймера за формою навчання та резервних JSON-копій.
 */

import { SCALE_48_TO_12, VARIANTS_DATA } from '../data/variantsData';
import {
  CLASS_OPTIONS,
  STUDY_FORM_OPTIONS,
  type AchievementLevel,
  type AutoScoreSummary,
  type BackupJsonPayload,
  type ClassNameOption,
  type ExamAnswers,
  type IntegrityTelemetry,
  type MatchLetter,
  type McqLetter,
  type StudyForm,
  type SubmissionRecord,
  type TeacherRubricScores,
  type TfValue,
  type VariantId,
} from '../types/diagnostic';
import { computeVariantCode, fnv1aHash } from './prng';

/**
 * Returns the fixed automatic exam duration based on the chosen study form:
 * - Змішана -> 45 minutes
 * - Екстернат -> 60 minutes
 * - Сімейна -> 60 minutes
 */
export function getTimerMinutesForStudyForm(studyForm: StudyForm): 45 | 60 {
  return studyForm === 'Змішана' ? 45 : 60;
}

export function normalizeClassName(raw: unknown): ClassNameOption {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const exact = CLASS_OPTIONS.find((opt) => opt === trimmed);
    if (exact) return exact;
    const matched = CLASS_OPTIONS.find((opt) => trimmed.toUpperCase().includes(opt));
    if (matched) return matched;
  }
  return '9-А';
}

export function normalizeStudyForm(
  raw: unknown,
  fallbackTimer?: number,
  fallbackClass?: string
): StudyForm {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const exact = STUDY_FORM_OPTIONS.find((opt) => opt === trimmed);
    if (exact) return exact;
  }
  const lowerClass = (fallbackClass || '').toLowerCase();
  if (lowerClass.includes('сімейн')) return 'Сімейна';
  if (lowerClass.includes('екстерн') || fallbackTimer === 60) return 'Екстернат';
  return 'Змішана';
}

export function createEmptyAnswers(): ExamAnswers {
  return {
    mcq: {},
    tf: {},
    matching: {},
    irac: { issue: '', rule: '', analysis: '', conclusion: '' },
    open: '',
  };
}

export function createEmptyRubric(): TeacherRubricScores {
  return {
    issue: 0,
    rule: 0,
    analysisGr2: 0,
    analysisGr3: 0,
    conclusion: 0,
    openGr1: 0,
    openGr3: 0,
  };
}

/**
 * Grades closed blocks I–III (max 30 points: GR1=12, GR2=10, GR3=8).
 * Untouched empty form is strictly guaranteed to return 0 / 30.
 */
export function gradeClosedAnswers(variantId: VariantId, answers: ExamAnswers): AutoScoreSummary {
  const variant = VARIANTS_DATA[variantId];
  const res: AutoScoreSummary = {
    total: 0,
    gr1: 0,
    gr2: 0,
    gr3: 0,
    details: { mcq: {}, tf: {}, matching: {} },
  };

  for (const q of variant.mcq) {
    const key = String(q.n);
    const ok = answers.mcq?.[key] === q.ans;
    res.details.mcq[key] = ok ? 1 : 0;
    if (ok) {
      res.total += 1;
      if (q.gr === 'GR1') res.gr1 += 1;
      else if (q.gr === 'GR2') res.gr2 += 1;
      else res.gr3 += 1;
    }
  }

  for (const q of variant.tf) {
    const key = String(q.n);
    const ok = answers.tf?.[key] === q.ans;
    res.details.tf[key] = ok ? 1 : 0;
    if (ok) {
      res.total += 1;
      if (q.gr === 'GR1') res.gr1 += 1;
      else if (q.gr === 'GR2') res.gr2 += 1;
      else res.gr3 += 1;
    }
  }

  for (const q of variant.matching) {
    const key = String(q.n);
    const uMap = answers.matching?.[key] || {};
    let pts = 0;
    for (const row of [1, 2, 3, 4] as const) {
      if (uMap[String(row)] === q.ans[row]) pts += 1;
    }
    res.details.matching[key] = pts;
    res.total += pts;
    if (q.gr === 'GR1') res.gr1 += pts;
    else if (q.gr === 'GR2') res.gr2 += pts;
    else res.gr3 += pts;
  }

  return res;
}

export function clampInt(value: number, min: number, max: number): number {
  const n = Number.isFinite(value) ? Math.round(value) : min;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeRubric(rubric?: Partial<TeacherRubricScores>): TeacherRubricScores {
  return {
    issue: clampInt(rubric?.issue ?? 0, 0, 2),
    rule: clampInt(rubric?.rule ?? 0, 0, 2),
    analysisGr2: clampInt(rubric?.analysisGr2 ?? 0, 0, 2),
    analysisGr3: clampInt(rubric?.analysisGr3 ?? 0, 0, 1),
    conclusion: clampInt(rubric?.conclusion ?? 0, 0, 3),
    openGr1: clampInt(rubric?.openGr1 ?? 0, 0, 4),
    openGr3: clampInt(rubric?.openGr3 ?? 0, 0, 4),
  };
}

/**
 * Converts 0..48 raw score to 0..12 official grade and achievement level.
 * Strictly honors 0 = «Не виконано» for untouched/zero-point submissions,
 * and 1..48 intervals per Наказ МОН № 722.
 */
export function convertRawTo12Point(raw48: number): { grade: number; level: AchievementLevel } {
  const clamped = clampInt(raw48, 0, 48);
  if (clamped <= 0) {
    return { grade: 0, level: 'Не виконано' };
  }
  for (const row of SCALE_48_TO_12) {
    if (clamped >= row.min && clamped <= row.max) {
      return { grade: row.grade, level: row.level };
    }
  }
  return { grade: 12, level: 'Високий' };
}

export function getGrLevel(score16: number): AchievementLevel {
  if (score16 <= 0) return 'Не виконано';
  if (score16 <= 4) return 'Початковий';
  if (score16 <= 8) return 'Середній';
  if (score16 <= 12) return 'Достатній';
  return 'Високий';
}

export function calculateTeacherTotals(
  autoSummary: { gr1: number; gr2: number; gr3: number; totalAuto: number },
  rubricInput: Partial<TeacherRubricScores>
) {
  const rubric = sanitizeRubric(rubricInput);
  const iracTotal = rubric.issue + rubric.rule + rubric.analysisGr2 + rubric.analysisGr3 + rubric.conclusion;
  const openTotal = rubric.openGr1 + rubric.openGr3;
  const openPoints = iracTotal + openTotal; // 0..18
  const finalRaw = autoSummary.totalAuto + openPoints; // 0..48

  const gr1Total = autoSummary.gr1 + rubric.openGr1; // 0..16
  const gr2Total = autoSummary.gr2 + rubric.issue + rubric.rule + rubric.analysisGr2; // 0..16
  const gr3Total = autoSummary.gr3 + rubric.analysisGr3 + rubric.conclusion + rubric.openGr3; // 0..16

  const { grade: finalGrade, level: finalLevel } = convertRawTo12Point(finalRaw);

  return {
    rubric,
    iracTotal,
    openTotal,
    openPoints,
    finalRaw,
    finalGrade,
    finalLevel,
    gr1Total,
    gr2Total,
    gr3Total,
  };
}

export function countAnsweredTasks(answers: ExamAnswers): {
  answeredCount: number;
  touchedCount: number;
  totalTasks: number;
  missingTasks: number[];
} {
  let answeredCount = 0;
  let touchedCount = 0;
  const missingTasks: number[] = [];

  for (let n = 1; n <= 12; n++) {
    if (answers.mcq?.[String(n)]) {
      answeredCount += 1;
      touchedCount += 1;
    } else {
      missingTasks.push(n);
    }
  }

  for (let n = 13; n <= 18; n++) {
    if (answers.tf?.[String(n)]) {
      answeredCount += 1;
      touchedCount += 1;
    } else {
      missingTasks.push(n);
    }
  }

  for (let n = 19; n <= 21; n++) {
    const m = answers.matching?.[String(n)] || {};
    const filled = [1, 2, 3, 4].filter((k) => Boolean(m[String(k)])).length;
    if (filled > 0) touchedCount += 1;
    if (filled === 4) {
      answeredCount += 1;
    } else {
      missingTasks.push(n);
    }
  }

  const ir = answers.irac || { issue: '', rule: '', analysis: '', conclusion: '' };
  const iracParts = [ir.issue, ir.rule, ir.analysis, ir.conclusion].filter((s) => (s || '').trim().length > 0).length;
  if (iracParts > 0) touchedCount += 1;
  if (iracParts === 4) {
    answeredCount += 1;
  } else {
    missingTasks.push(22);
  }

  const openTrimmed = (answers.open || '').trim();
  if (openTrimmed.length > 0) touchedCount += 1;
  if (openTrimmed.length >= 15) {
    answeredCount += 1;
  } else {
    missingTasks.push(23);
  }

  return { answeredCount, touchedCount, totalTasks: 23, missingTasks };
}

export type WarningTier = 'empty' | 'partial' | 'complete';

export function getSubmissionWarningTier(answers: ExamAnswers): {
  tier: WarningTier;
  answeredCount: number;
  touchedCount: number;
  missingCount: number;
} {
  const stats = countAnsweredTasks(answers);
  if (stats.touchedCount === 0) {
    return { tier: 'empty', answeredCount: 0, touchedCount: 0, missingCount: 23 };
  }
  if (stats.answeredCount < 23) {
    return {
      tier: 'partial',
      answeredCount: stats.answeredCount,
      touchedCount: stats.touchedCount,
      missingCount: 23 - stats.answeredCount,
    };
  }
  return { tier: 'complete', answeredCount: 23, touchedCount: 23, missingCount: 0 };
}

export function countWords(text: string): number {
  const trimmed = (text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

const VALID_MCQ = new Set<McqLetter>(['А', 'Б', 'В', 'Г']);
const VALID_TF = new Set<TfValue>(['Так', 'Ні']);
const VALID_MATCH = new Set<MatchLetter>(['А', 'Б', 'В', 'Г', 'Д']);

export function sanitizeAnswers(raw: unknown): ExamAnswers {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const mcqRaw = (obj.mcq && typeof obj.mcq === 'object' ? obj.mcq : {}) as Record<string, unknown>;
  const tfRaw = (obj.tf && typeof obj.tf === 'object' ? obj.tf : {}) as Record<string, unknown>;
  const matchRaw = (obj.matching && typeof obj.matching === 'object' ? obj.matching : {}) as Record<string, unknown>;
  const iracRaw = (obj.irac && typeof obj.irac === 'object' ? obj.irac : {}) as Record<string, unknown>;

  const mcq: Record<string, McqLetter> = {};
  for (let n = 1; n <= 12; n++) {
    const val = mcqRaw[String(n)];
    if (typeof val === 'string' && VALID_MCQ.has(val as McqLetter)) {
      mcq[String(n)] = val as McqLetter;
    }
  }

  const tf: Record<string, TfValue> = {};
  for (let n = 13; n <= 18; n++) {
    const val = tfRaw[String(n)];
    if (typeof val === 'string' && VALID_TF.has(val as TfValue)) {
      tf[String(n)] = val as TfValue;
    }
  }

  const matching: Record<string, Record<string, MatchLetter>> = {};
  for (let n = 19; n <= 21; n++) {
    const rowObj = matchRaw[String(n)];
    if (rowObj && typeof rowObj === 'object') {
      const cleanRow: Record<string, MatchLetter> = {};
      for (const k of ['1', '2', '3', '4']) {
        const val = (rowObj as Record<string, unknown>)[k];
        if (typeof val === 'string' && VALID_MATCH.has(val as MatchLetter)) {
          cleanRow[k] = val as MatchLetter;
        }
      }
      if (Object.keys(cleanRow).length > 0) {
        matching[String(n)] = cleanRow;
      }
    }
  }

  const trimMax = (val: unknown, maxLen: number) =>
    typeof val === 'string' ? val.slice(0, maxLen) : '';

  return {
    mcq,
    tf,
    matching,
    irac: {
      issue: trimMax(iracRaw.issue, 2000),
      rule: trimMax(iracRaw.rule, 2000),
      analysis: trimMax(iracRaw.analysis, 3000),
      conclusion: trimMax(iracRaw.conclusion, 2000),
    },
    open: trimMax(obj.open, 5000),
  };
}

export function computeSubmissionChecksum(payload: Omit<BackupJsonPayload, 'checksum'>): string {
  const canonical = JSON.stringify({
    schemaVersion: payload.schemaVersion,
    student: payload.student,
    answers: payload.answers,
    autoSummary: payload.autoSummary,
    integrity: payload.integrity,
  });
  const h1 = fnv1aHash(canonical);
  const h2 = fnv1aHash(`pravo9-salt-2026|${canonical}|${canonical.length}`);
  return `${h1.toString(16).padStart(8, '0')}-${h2.toString(16).padStart(8, '0')}`;
}

export function buildBackupJsonPayload(
  record: {
    uid: string;
    email: string;
    fullName: string;
    className: string;
    studyForm?: StudyForm;
    note: string;
    variantId: VariantId;
    timerMinutes: 0 | 45 | 60;
    oopNoTimer: boolean;
    answers: ExamAnswers;
    integrity: IntegrityTelemetry;
    submittedAt?: string;
    rubricMarks?: TeacherRubricScores;
    teacherComment?: string;
  },
  source: BackupJsonPayload['source']
): BackupJsonPayload {
  const cleanAnswers = sanitizeAnswers(record.answers);
  const auto = gradeClosedAnswers(record.variantId, cleanAnswers);
  const resolvedStudyForm = normalizeStudyForm(
    record.studyForm,
    record.timerMinutes,
    record.className
  );
  const base: Omit<BackupJsonPayload, 'checksum'> = {
    schemaVersion: '1.1',
    app: 'pravo9-eksternat',
    exportedAt: new Date().toISOString(),
    source,
    student: {
      uid: record.uid,
      email: record.email,
      name: record.fullName.trim().slice(0, 140),
      school: record.className.trim().slice(0, 120) || '9-А',
      studyForm: resolvedStudyForm,
      date: record.submittedAt || new Date().toISOString(),
      note: (record.note || '').trim().slice(0, 300),
      variantId: record.variantId,
      timerMinutes: record.timerMinutes,
      oopNoTimer: record.oopNoTimer,
    },
    answers: cleanAnswers,
    autoSummary: {
      gr1: auto.gr1,
      gr2: auto.gr2,
      gr3: auto.gr3,
      totalAuto: auto.total,
    },
    integrity: record.integrity,
    ...(record.rubricMarks ? { teacherRubric: sanitizeRubric(record.rubricMarks) } : {}),
    ...(record.teacherComment ? { teacherComment: record.teacherComment.slice(0, 2000) } : {}),
  };

  return {
    ...base,
    checksum: computeSubmissionChecksum(base),
  };
}

export interface ParsedBackupResult {
  submission: SubmissionRecord;
  checksumValid: boolean;
  checksumWarning: string | null;
  sourceFormat: 'v1.1' | 'legacy-html';
}

/**
 * Parses both unified schemaVersion '1.1' backup files AND legacy single-file HTML .json exports.
 * Independently recalculates auto-scores and normalizes every field to match Firestore schema rules.
 */
export function parseBackupJson(rawJson: unknown): ParsedBackupResult {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Файл не містить коректного JSON-об’єкта.');
  }
  const obj = rawJson as Record<string, unknown>;

  // Case 1: Unified schemaVersion '1.1'
  if (obj.schemaVersion === '1.1' && obj.student && typeof obj.student === 'object') {
    const st = obj.student as Record<string, unknown>;
    const variantNum = Number(st.variantId);
    if (![1, 2, 3, 4, 5].includes(variantNum)) {
      throw new Error('У файлі вказано некоректний номер варіанта (очікується 1–5).');
    }
    const variantId = variantNum as VariantId;
    const answers = sanitizeAnswers(obj.answers);
    const auto = gradeClosedAnswers(variantId, answers);

    const rawUid = typeof st.uid === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(st.uid)
      ? st.uid
      : `backup_${fnv1aHash(`${st.name}|${st.date}|${variantId}`).toString(16)}`;
    const fullName = (typeof st.name === 'string' ? st.name : 'Учень без ПІБ').trim().slice(0, 140) || 'Учень без ПІБ';
    const className = (typeof st.school === 'string' ? st.school : '9-А').trim().slice(0, 120) || '9-А';
    const email = (typeof st.email === 'string' && st.email.includes('@') ? st.email : 'offline@student.local').trim().slice(0, 160);
    const note = (typeof st.note === 'string' ? st.note : '').trim().slice(0, 300);
    const timerMinutes: 0 | 45 | 60 = st.timerMinutes === 60 ? 60 : st.timerMinutes === 0 ? 0 : 45;
    const studyForm = normalizeStudyForm(st.studyForm, timerMinutes, className);
    const oopNoTimer = Boolean(st.oopNoTimer || timerMinutes === 0);

    const rawInt = (obj.integrity && typeof obj.integrity === 'object' ? obj.integrity : {}) as Record<string, unknown>;
    const integrity: IntegrityTelemetry = {
      variantCode:
        typeof rawInt.variantCode === 'string' && rawInt.variantCode.length <= 32
          ? rawInt.variantCode
          : computeVariantCode(rawUid, variantId),
      pledgeAcceptedAt:
        typeof rawInt.pledgeAcceptedAt === 'string' ? rawInt.pledgeAcceptedAt.slice(0, 40) : '',
      theoryLockedDuringExam: Boolean(rawInt.theoryLockedDuringExam),
      pasteAttempts: clampInt(Number(rawInt.pasteAttempts ?? 0), 0, 999),
      tabSwitches: clampInt(Number(rawInt.tabSwitches ?? 0), 0, 999),
      awaySeconds: clampInt(Number(rawInt.awaySeconds ?? 0), 0, 86400),
    };

    const rubricMarks = sanitizeRubric(obj.teacherRubric as Partial<TeacherRubricScores> | undefined);
    const totals = calculateTeacherTotals(
      { gr1: auto.gr1, gr2: auto.gr2, gr3: auto.gr3, totalAuto: auto.total },
      rubricMarks
    );

    const checksumStudent: BackupJsonPayload['student'] = {
      uid: typeof st.uid === 'string' ? st.uid : '',
      email: typeof st.email === 'string' ? st.email : '',
      name: typeof st.name === 'string' ? st.name : '',
      school: typeof st.school === 'string' ? st.school : '',
      ...(typeof st.studyForm === 'string' ? { studyForm: st.studyForm as StudyForm } : {}),
      date: typeof st.date === 'string' ? st.date : '',
      note: typeof st.note === 'string' ? st.note : '',
      variantId,
      timerMinutes,
      oopNoTimer,
    };

    const expectedChecksum = computeSubmissionChecksum({
      schemaVersion: '1.1',
      app: 'pravo9-eksternat',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
      source: (obj.source as BackupJsonPayload['source']) || 'offline-student',
      student: checksumStudent,
      answers,
      autoSummary: (obj.autoSummary as BackupJsonPayload['autoSummary']) || {
        gr1: auto.gr1,
        gr2: auto.gr2,
        gr3: auto.gr3,
        totalAuto: auto.total,
      },
      integrity,
    });

    const checksumValid = typeof obj.checksum === 'string' && obj.checksum === expectedChecksum;
    const checksumWarning = checksumValid
      ? null
      : 'Контрольна сума файлу не збігається — можливо, файл редагувався вручну. Автобали перераховано незалежно.';

    const hasTeacherScores = totals.openPoints > 0 || (typeof obj.teacherComment === 'string' && obj.teacherComment.trim().length > 0);

    return {
      sourceFormat: 'v1.1',
      checksumValid,
      checksumWarning,
      submission: {
        uid: rawUid,
        email,
        fullName,
        className,
        studyForm,
        note,
        variantId,
        timerMinutes,
        oopNoTimer,
        answers,
        autoSummary: {
          gr1: auto.gr1,
          gr2: auto.gr2,
          gr3: auto.gr3,
          totalAuto: auto.total,
        },
        integrity,
        status: hasTeacherScores ? 'graded' : 'submitted',
        rubricMarks: totals.rubric,
        openPoints: totals.openPoints,
        finalRaw: totals.finalRaw,
        finalGrade: totals.finalGrade,
        finalLevel: totals.finalLevel,
        gr1Total: totals.gr1Total,
        gr2Total: totals.gr2Total,
        gr3Total: totals.gr3Total,
        teacherComment: typeof obj.teacherComment === 'string' ? obj.teacherComment.slice(0, 2000) : '',
        importNote: checksumValid
          ? 'Імпортовано з резервної JSON-копії (v1.1, контрольна сума підтверджена).'
          : 'Імпортовано з резервної JSON-копії (v1.1, увага: контрольна сума не збігалася, автобали перераховано).',
        submittedAt: typeof st.date === 'string' && st.date ? st.date.slice(0, 40) : new Date().toISOString(),
        ...(hasTeacherScores ? { gradedAt: new Date().toISOString() } : {}),
      },
    };
  }

  // Case 2: Legacy single-file HTML export
  if (typeof obj.variantId === 'number' && [1, 2, 3, 4, 5].includes(obj.variantId) && obj.answers) {
    const variantId = obj.variantId as VariantId;
    const answers = sanitizeAnswers(obj.answers);
    const auto = gradeClosedAnswers(variantId, answers);
    const fullName = (typeof obj.studentName === 'string' ? obj.studentName : 'Учень (офлайн)').trim().slice(0, 140) || 'Учень (офлайн)';
    const className = (typeof obj.studentClass === 'string' ? obj.studentClass : '9-А').trim().slice(0, 120) || '9-А';
    const submittedAt = typeof obj.finishedAt === 'string' && obj.finishedAt
      ? obj.finishedAt.slice(0, 40)
      : typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt.slice(0, 40)
        : new Date().toISOString();
    const uid = `backup_${fnv1aHash(`${fullName}|${submittedAt}|${variantId}`).toString(16)}`;
    const timerMinutes: 0 | 45 | 60 = obj.timerMinutes === 60 ? 60 : obj.timerMinutes === 0 ? 0 : 45;
    const studyForm = normalizeStudyForm(obj.studyForm, timerMinutes, className);
    const rubricMarks = sanitizeRubric(obj.teacherRubric as Partial<TeacherRubricScores> | undefined);
    const totals = calculateTeacherTotals(
      { gr1: auto.gr1, gr2: auto.gr2, gr3: auto.gr3, totalAuto: auto.total },
      rubricMarks
    );

    return {
      sourceFormat: 'legacy-html',
      checksumValid: true,
      checksumWarning: 'Файл створено в автономній офлайн-версії HTML (без контрольної суми v1.1). Автобали перераховано незалежно.',
      submission: {
        uid,
        email: 'offline@student.local',
        fullName,
        className,
        studyForm,
        note: '',
        variantId,
        timerMinutes,
        oopNoTimer: timerMinutes === 0,
        answers,
        autoSummary: {
          gr1: auto.gr1,
          gr2: auto.gr2,
          gr3: auto.gr3,
          totalAuto: auto.total,
        },
        integrity: {
          variantCode: computeVariantCode(uid, variantId),
          pledgeAcceptedAt: typeof obj.startedAt === 'string' ? obj.startedAt.slice(0, 40) : '',
          theoryLockedDuringExam: true,
          pasteAttempts: 0,
          tabSwitches: clampInt(Number(obj.tabSwitches ?? 0), 0, 999),
          awaySeconds: 0,
        },
        status: totals.openPoints > 0 ? 'graded' : 'submitted',
        rubricMarks: totals.rubric,
        openPoints: totals.openPoints,
        finalRaw: totals.finalRaw,
        finalGrade: totals.finalGrade,
        finalLevel: totals.finalLevel,
        gr1Total: totals.gr1Total,
        gr2Total: totals.gr2Total,
        gr3Total: totals.gr3Total,
        teacherComment:
          obj.teacherRubric && typeof (obj.teacherRubric as Record<string, unknown>).comment === 'string'
            ? String((obj.teacherRubric as Record<string, unknown>).comment).slice(0, 2000)
            : '',
        importNote: 'Імпортовано з автономного файлу результатів (формат HTML v1.0).',
        submittedAt,
      },
    };
  }

  throw new Error('Непідтримуваний формат JSON-файлу результатів.');
}
