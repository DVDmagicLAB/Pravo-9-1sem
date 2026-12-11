/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 */

export type GrCode = 'GR1' | 'GR2' | 'GR3';

export type VariantId = 1 | 2 | 3 | 4 | 5;

export const CLASS_OPTIONS = ['9-А', '9-Б', '9-В', '9-Г', '9-Д'] as const;
export type ClassNameOption = (typeof CLASS_OPTIONS)[number];

export const STUDY_FORM_OPTIONS = ['Змішана', 'Екстернат', 'Сімейна'] as const;
export type StudyForm = (typeof STUDY_FORM_OPTIONS)[number];

export type McqLetter = 'А' | 'Б' | 'В' | 'Г';
export type MatchLetter = 'А' | 'Б' | 'В' | 'Г' | 'Д';
export type TfValue = 'Так' | 'Ні';

export interface McqQuestion {
  n: number;
  topic: string;
  gr: GrCode;
  t: string;
  opts: [string, string, string, string];
  ans: McqLetter;
}

export interface TfQuestion {
  n: number;
  gr: GrCode;
  t: string;
  ans: TfValue;
}

export interface MatchingQuestion {
  n: number;
  gr: GrCode;
  title: string;
  left: [string, string, string, string];
  right: [string, string, string, string, string];
  ans: Record<1 | 2 | 3 | 4, MatchLetter>;
}

export interface IracTask {
  n: number;
  topic: string;
  text: string;
  model: {
    issue: string;
    rule: string;
    analysis: string;
    conclusion: string;
  };
  modelSummary: string;
}

export interface OpenTask {
  n: number;
  text: string;
  model: string;
}

export interface VariantData {
  id: VariantId;
  mcq: McqQuestion[];
  tf: TfQuestion[];
  matching: MatchingQuestion[];
  irac: IracTask;
  open: OpenTask;
}

export interface IracAnswer {
  issue: string;
  rule: string;
  analysis: string;
  conclusion: string;
}

export interface ExamAnswers {
  mcq: Record<string, McqLetter>;
  tf: Record<string, TfValue>;
  matching: Record<string, Record<string, MatchLetter>>;
  irac: IracAnswer;
  open: string;
}

export interface AutoScoreSummary {
  total: number; // 0..30
  gr1: number;   // 0..12
  gr2: number;   // 0..10
  gr3: number;   // 0..8
  details: {
    mcq: Record<string, number>;
    tf: Record<string, number>;
    matching: Record<string, number>;
  };
}

export interface TeacherRubricScores {
  issue: number;       // 0..2 (GR2)
  rule: number;        // 0..2 (GR2)
  analysisGr2: number; // 0..2 (GR2)
  analysisGr3: number; // 0..1 (GR3)
  conclusion: number;  // 0..3 (GR3)
  openGr1: number;     // 0..4 (GR1)
  openGr3: number;     // 0..4 (GR3)
}

export interface IntegrityTelemetry {
  variantCode: string;
  pledgeAcceptedAt: string;
  theoryLockedDuringExam: boolean;
  pasteAttempts: number;
  tabSwitches: number;
  awaySeconds: number;
}

export type AchievementLevel =
  | 'Не виконано'
  | 'Початковий'
  | 'Середній'
  | 'Достатній'
  | 'Високий';

export type SubmissionStatus = 'submitted' | 'graded';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  className: ClassNameOption;
  studyForm: StudyForm;
  note: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubmissionRecord {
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
  autoSummary: {
    gr1: number;
    gr2: number;
    gr3: number;
    totalAuto: number;
  };
  integrity: IntegrityTelemetry;
  status: SubmissionStatus;
  rubricMarks: TeacherRubricScores;
  openPoints: number;     // 0..18
  finalRaw: number;       // 0..48
  finalGrade: number;     // 0..12
  finalLevel: AchievementLevel;
  gr1Total: number;       // 0..16
  gr2Total: number;       // 0..16
  gr3Total: number;       // 0..16
  teacherComment: string;
  importNote: string;
  submittedAt: string;
  gradedAt?: string;
}

export interface BackupJsonPayload {
  schemaVersion: '1.1';
  app: 'pravo9-eksternat';
  exportedAt: string;
  source: 'cloud-backup' | 'offline-student' | 'teacher-export';
  student: {
    uid: string;
    email: string;
    name: string;
    school: string;
    studyForm?: StudyForm;
    date: string;
    note: string;
    variantId: VariantId;
    timerMinutes: 0 | 45 | 60;
    oopNoTimer: boolean;
  };
  answers: ExamAnswers;
  autoSummary: {
    gr1: number;
    gr2: number;
    gr3: number;
    totalAuto: number;
  };
  integrity: IntegrityTelemetry;
  teacherRubric?: TeacherRubricScores;
  teacherComment?: string;
  checksum: string;
}

export type ExamTextScale = 'sm' | 'md' | 'lg';
export type StudentStep = 1 | 2 | 3 | 4;
