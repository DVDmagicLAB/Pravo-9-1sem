/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Unit tests for scoring engine, 5-variant parity, PRNG shuffling, random variant assignment,
 * studyForm timer mapping, and JSON backup parsing.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS_DATA, VARIANT_IDS } from '../data/variantsData';
import { computeVariantCode, getShuffledMcqOptions, pickRandomVariant } from './prng';
import {
  buildBackupJsonPayload,
  calculateTeacherTotals,
  convertRawTo12Point,
  createEmptyAnswers,
  getGrLevel,
  getSubmissionWarningTier,
  getTimerMinutesForStudyForm,
  gradeClosedAnswers,
  normalizeClassName,
  normalizeStudyForm,
  parseBackupJson,
} from './scoring';
import type { ExamAnswers, VariantId } from '../types/diagnostic';

test('all 5 variants have exactly 23 tasks and perfect 16/16/16 GR parity', () => {
  for (const vid of VARIANT_IDS) {
    const v = VARIANTS_DATA[vid];
    assert.equal(v.mcq.length, 12, `Variant ${vid} MCQ count`);
    assert.equal(v.tf.length, 6, `Variant ${vid} TF count`);
    assert.equal(v.matching.length, 3, `Variant ${vid} Matching count`);

    // Construct a 100% perfect answer sheet
    const perfect: ExamAnswers = createEmptyAnswers();
    for (const q of v.mcq) perfect.mcq[String(q.n)] = q.ans;
    for (const q of v.tf) perfect.tf[String(q.n)] = q.ans;
    for (const q of v.matching) {
      perfect.matching[String(q.n)] = {
        '1': q.ans[1],
        '2': q.ans[2],
        '3': q.ans[3],
        '4': q.ans[4],
      };
    }

    const auto = gradeClosedAnswers(vid, perfect);
    assert.equal(auto.total, 30, `Variant ${vid} max auto = 30`);
    assert.equal(auto.gr1, 12, `Variant ${vid} auto GR1 = 12`);
    assert.equal(auto.gr2, 10, `Variant ${vid} auto GR2 = 10`);
    assert.equal(auto.gr3, 8, `Variant ${vid} auto GR3 = 8`);

    const fullTotals = calculateTeacherTotals(
      { gr1: auto.gr1, gr2: auto.gr2, gr3: auto.gr3, totalAuto: auto.total },
      { issue: 2, rule: 2, analysisGr2: 2, analysisGr3: 1, conclusion: 3, openGr1: 4, openGr3: 4 }
    );
    assert.equal(fullTotals.openPoints, 18);
    assert.equal(fullTotals.finalRaw, 48);
    assert.equal(fullTotals.gr1Total, 16);
    assert.equal(fullTotals.gr2Total, 16);
    assert.equal(fullTotals.gr3Total, 16);
    assert.equal(fullTotals.finalGrade, 12);
    assert.equal(fullTotals.finalLevel, 'Високий');
  }
});

test('untouched empty form guarantees exact 0 / 30 auto points and grade 0 Не виконано', () => {
  const empty = createEmptyAnswers();
  for (const vid of VARIANT_IDS) {
    const auto = gradeClosedAnswers(vid, empty);
    assert.equal(auto.total, 0);
    assert.equal(auto.gr1, 0);
    assert.equal(auto.gr2, 0);
    assert.equal(auto.gr3, 0);

    const totals = calculateTeacherTotals(
      { gr1: auto.gr1, gr2: auto.gr2, gr3: auto.gr3, totalAuto: auto.total },
      {}
    );
    assert.equal(totals.finalRaw, 0);
    assert.equal(totals.finalGrade, 0);
    assert.equal(totals.finalLevel, 'Не виконано');
  }

  const warning = getSubmissionWarningTier(empty);
  assert.equal(warning.tier, 'empty');
  assert.equal(warning.answeredCount, 0);
  assert.equal(warning.missingCount, 23);
});

test('48-to-12 point conversion boundaries match МОН № 722 specification', () => {
  assert.deepEqual(convertRawTo12Point(0), { grade: 0, level: 'Не виконано' });
  assert.deepEqual(convertRawTo12Point(1), { grade: 1, level: 'Початковий' });
  assert.deepEqual(convertRawTo12Point(3), { grade: 1, level: 'Початковий' });
  assert.deepEqual(convertRawTo12Point(4), { grade: 2, level: 'Початковий' });
  assert.deepEqual(convertRawTo12Point(11), { grade: 3, level: 'Початковий' });
  assert.deepEqual(convertRawTo12Point(12), { grade: 4, level: 'Середній' });
  assert.deepEqual(convertRawTo12Point(23), { grade: 6, level: 'Середній' });
  assert.deepEqual(convertRawTo12Point(24), { grade: 7, level: 'Достатній' });
  assert.deepEqual(convertRawTo12Point(30), { grade: 8, level: 'Достатній' });
  assert.deepEqual(convertRawTo12Point(35), { grade: 9, level: 'Достатній' });
  assert.deepEqual(convertRawTo12Point(36), { grade: 10, level: 'Високий' });
  assert.deepEqual(convertRawTo12Point(43), { grade: 11, level: 'Високий' });
  assert.deepEqual(convertRawTo12Point(44), { grade: 12, level: 'Високий' });
  assert.deepEqual(convertRawTo12Point(48), { grade: 12, level: 'Високий' });

  assert.equal(getGrLevel(0), 'Не виконано');
  assert.equal(getGrLevel(4), 'Початковий');
  assert.equal(getGrLevel(8), 'Середній');
  assert.equal(getGrLevel(12), 'Достатній');
  assert.equal(getGrLevel(16), 'Високий');
});

test('deterministic MCQ option shuffling preserves all 4 canonical keys and is reproducible', () => {
  const opts: [string, string, string, string] = ['Opt 1', 'Opt 2', 'Opt 3', 'Opt 4'];
  const first = getShuffledMcqOptions('student-uid-42', 2, 5, opts);
  const second = getShuffledMcqOptions('student-uid-42', 2, 5, opts);
  assert.deepEqual(first, second);
  assert.deepEqual(first.map((o) => o.displayLetter), ['А', 'Б', 'В', 'Г']);
  assert.deepEqual([...first.map((o) => o.canonicalKey)].sort(), ['А', 'Б', 'В', 'Г']);
  assert.match(computeVariantCode('student-uid-42', 2), /^V-[0-9A-F]{8}$/);
});

test('JSON backup round-trip validates checksum, detects tampering, and supports legacy HTML exports', () => {
  const answers = createEmptyAnswers();
  answers.mcq['1'] = VARIANTS_DATA[2].mcq[0].ans; // 1 pt
  answers.tf['13'] = VARIANTS_DATA[2].tf[0].ans; // 1 pt
  answers.irac.issue = 'Чи підлягають відповідальності Артем і Олег?';

  const backup = buildBackupJsonPayload(
    {
      uid: 'uid_student_99',
      email: 'sofiia@school.ua',
      fullName: 'Коваленко Софія',
      className: '9-А',
      studyForm: 'Сімейна',
      note: '',
      variantId: 2,
      timerMinutes: 60,
      oopNoTimer: false,
      answers,
      integrity: {
        variantCode: computeVariantCode('uid_student_99', 2),
        pledgeAcceptedAt: '2026-12-10T10:00:00.000Z',
        theoryLockedDuringExam: true,
        pasteAttempts: 1,
        tabSwitches: 2,
        awaySeconds: 12,
      },
    },
    'cloud-backup'
  );

  const parsed = parseBackupJson(backup);
  assert.equal(parsed.checksumValid, true);
  assert.equal(parsed.checksumWarning, null);
  assert.equal(parsed.submission.autoSummary.totalAuto, 2);
  assert.equal(parsed.submission.uid, 'uid_student_99');
  assert.equal(parsed.submission.className, '9-А');
  assert.equal(parsed.submission.studyForm, 'Сімейна');

  // Tamper with autoSummary in JSON -> checksum fails, auto-score recalculated honestly!
  const tampered = structuredClone(backup);
  tampered.autoSummary.totalAuto = 30;
  const parsedTampered = parseBackupJson(tampered);
  assert.equal(parsedTampered.checksumValid, false);
  assert.ok(parsedTampered.checksumWarning);
  assert.equal(parsedTampered.submission.autoSummary.totalAuto, 2);

  // Legacy single-file HTML export format
  const legacyExport = {
    studentName: 'Петренко Іван',
    studentClass: '9 клас (Екстернат)',
    variantId: 1 as VariantId,
    timerMinutes: 60,
    finishedAt: '2026-12-10T12:00:00.000Z',
    tabSwitches: 1,
    answers: {
      mcq: { '1': 'Б' },
      tf: { '13': 'Так' },
      matching: { '19': { '1': 'В', '2': 'А', '3': 'Г', '4': 'Б' } },
      irac: { issue: 'Питання', rule: 'ст. 58 КУ', analysis: 'Аналіз', conclusion: 'Висновок' },
      open: 'Верховенство права гарантує справедливість.',
    },
  };
  const parsedLegacy = parseBackupJson(legacyExport);
  assert.equal(parsedLegacy.sourceFormat, 'legacy-html');
  assert.equal(parsedLegacy.submission.autoSummary.totalAuto, 6);
  assert.equal(parsedLegacy.submission.studyForm, 'Екстернат');
});

test('fixed automatic timer matches studyForm and random variant stays strictly in 1..5', () => {
  assert.equal(getTimerMinutesForStudyForm('Змішана'), 45);
  assert.equal(getTimerMinutesForStudyForm('Екстернат'), 60);
  assert.equal(getTimerMinutesForStudyForm('Сімейна'), 60);

  assert.equal(normalizeClassName('9-В'), '9-В');
  assert.equal(normalizeClassName('9-Д (Змішана)'), '9-Д');
  assert.equal(normalizeClassName('9 клас (Екстернат)'), '9-А');

  assert.equal(normalizeStudyForm('Сімейна'), 'Сімейна');
  assert.equal(normalizeStudyForm(undefined, 60, '9-Б'), 'Екстернат');
  assert.equal(normalizeStudyForm(undefined, 45, '9-Б'), 'Змішана');

  const seen = new Set<VariantId>();
  for (let i = 0; i < 200; i++) {
    const v = pickRandomVariant();
    assert.ok([1, 2, 3, 4, 5].includes(v), `Variant ${v} must be in 1..5`);
    seen.add(v);
  }
  assert.ok(seen.size >= 3, 'Random variant picker should produce diverse variants across 200 draws');
});
