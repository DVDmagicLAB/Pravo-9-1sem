/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Спільний модуль перевірки роботи за рубриками IRAC (10 б.) та Есе (8 б.)
 * із миттєвим перерахунком 0–48 -> 0–12, профілем ГР1–ГР3, телеметрією доброчесності
 * та друкованим офіційним протоколом A4.
 */

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, Printer, Save, Trash2 } from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import {
  IRAC_RUBRIC_DESCRIPTORS,
  OPEN_RUBRIC_DESCRIPTORS,
  VARIANTS_DATA,
} from '../data/variantsData';
import type { SubmissionRecord, TeacherRubricScores } from '../types/diagnostic';
import {
  buildBackupJsonPayload,
  calculateTeacherTotals,
  getGrLevel,
  gradeClosedAnswers,
} from '../utils/scoring';

interface GradingProtocolWorkspaceProps {
  submission: SubmissionRecord;
  onBack?: () => void;
  onSaveGrade?: (rubric: TeacherRubricScores, comment: string) => Promise<void>;
  onResetAttempt?: () => Promise<void>;
  saving?: boolean;
  saveStatusMsg?: string | null;
}

export function GradingProtocolWorkspace({
  submission,
  onBack,
  onSaveGrade,
  onResetAttempt,
  saving = false,
  saveStatusMsg = null,
}: GradingProtocolWorkspaceProps) {
  const [rubric, setRubric] = useState<TeacherRubricScores>(submission.rubricMarks);
  const [comment, setComment] = useState<string>(submission.teacherComment || '');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setRubric(submission.rubricMarks);
    setComment(submission.teacherComment || '');
    setConfirmReset(false);
  }, [submission]);

  const variant = VARIANTS_DATA[submission.variantId];
  const autoDetail = useMemo(
    () => gradeClosedAnswers(submission.variantId, submission.answers),
    [submission.variantId, submission.answers]
  );

  const totals = useMemo(
    () =>
      calculateTeacherTotals(
        {
          gr1: autoDetail.gr1,
          gr2: autoDetail.gr2,
          gr3: autoDetail.gr3,
          totalAuto: autoDetail.total,
        },
        rubric
      ),
    [autoDetail, rubric]
  );

  const handleExportGradedJson = () => {
    const payload = buildBackupJsonPayload(
      {
        uid: submission.uid,
        email: submission.email,
        fullName: submission.fullName,
        className: submission.className,
        studyForm: submission.studyForm,
        note: submission.note,
        variantId: submission.variantId,
        timerMinutes: submission.timerMinutes,
        oopNoTimer: submission.oopNoTimer,
        answers: submission.answers,
        integrity: submission.integrity,
        submittedAt: submission.submittedAt,
        rubricMarks: totals.rubric,
        teacherComment: comment,
      },
      'teacher-export'
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const a = document.createElement('a');
    const safeName = submission.fullName.replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9]+/g, '_');
    a.href = URL.createObjectURL(blob);
    a.download = `PROTOKOL_Pravo9_V${submission.variantId}_${safeName}_Grade${totals.finalGrade}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Strip (Hidden on Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>До журналу робіт</span>
          </button>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Друк / PDF протоколу A4</span>
          </button>
          <button
            type="button"
            onClick={handleExportGradedJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Експорт протоколу (.json)</span>
          </button>
          {onSaveGrade && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveGrade(totals.rubric, comment)}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:text-[#0E1116] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Збереження...' : 'Зберегти оцінку в журналі'}</span>
            </button>
          )}
        </div>
      </div>

      {saveStatusMsg && (
        <div
          role="status"
          className="no-print p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveStatusMsg}</span>
        </div>
      )}

      {/* PROTOCOL HEADER & SUMMARY KPIs */}
      <section className="print-surface print-avoid-break bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
        <div className="text-center border-b border-slate-200 dark:border-[#2B3440] pb-4 space-y-1">
          <p className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
            ПРОТОКОЛ СЕМЕСТРОВОГО ДІАГНОСТИЧНОГО ОЦІНЮВАННЯ УЧНЯ
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF]">
            {LICENSE_INFO.subject} · {LICENSE_INFO.sectionTitle} · {LICENSE_INFO.academicYear}
          </p>
        </div>

        {/* Metadata Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody>
              <tr className="border-b border-slate-200 dark:border-[#2B3440]">
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF] w-1/5">
                  ПІБ учня
                </th>
                <td className="py-2 pr-4 font-bold text-slate-900 dark:text-[#F3F4F6]">
                  {submission.fullName}
                </td>
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF] w-1/5">
                  Клас / форма
                </th>
                <td className="py-2 text-slate-800 dark:text-[#F3F4F6]">
                  {submission.className}
                  {submission.studyForm ? ` · ${submission.studyForm}` : ''}
                </td>
              </tr>
              <tr className="border-b border-slate-200 dark:border-[#2B3440]">
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF]">
                  Варіант / код
                </th>
                <td className="py-2 pr-4 text-slate-800 dark:text-[#F3F4F6]">
                  Варіант {submission.variantId} ·{' '}
                  <span className="font-mono text-xs">{submission.integrity.variantCode}</span>
                </td>
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF]">
                  Дата здачі
                </th>
                <td className="py-2 font-mono text-xs text-slate-800 dark:text-[#F3F4F6]">
                  {new Date(submission.submittedAt).toLocaleString('uk-UA')}
                </td>
              </tr>
              <tr>
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF]">
                  Тривалість
                </th>
                <td className="py-2 pr-4 text-slate-800 dark:text-[#F3F4F6]">
                  {submission.timerMinutes === 0
                    ? 'Без таймера'
                    : `${submission.timerMinutes} хв`}
                </td>
                <th className="py-2 pr-4 text-left font-semibold text-slate-500 dark:text-[#9CA3AF]">
                  Академічна доброчесність
                </th>
                <td className="py-2 text-xs text-slate-700 dark:text-[#D1D5DB] font-mono tabular-nums">
                  Вкладок: {submission.integrity.tabSwitches} ({submission.integrity.awaySeconds} с) ·
                  Вставок: {submission.integrity.pasteAttempts} · Декларація:{' '}
                  {submission.integrity.pledgeAcceptedAt ? 'Так' : 'Ні'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {submission.importNote && (
          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-lg px-3 py-2">
            {submission.importNote}
          </p>
        )}

        {/* 4 Summary KPI Boxes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]">
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">Сума первинних балів</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#4338CA] dark:text-[#E0A83B]">
              {totals.finalRaw} / 48
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-500">
              {Math.round((totals.finalRaw / 48) * 100)}% виконання
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]">
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">Семестрова оцінка</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {totals.finalGrade} / 12
            </p>
            <p className="text-xs text-slate-500">Єдина оцінка в журнал</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]">
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">Рівень досягнень</p>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6] mt-1">
              {totals.finalLevel}
            </p>
            <p className="text-xs text-slate-500">Наказ МОН № 722</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]">
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">Складові балів</p>
            <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-[#F3F4F6] mt-1">
              {autoDetail.total} + {totals.iracTotal} + {totals.openTotal}
            </p>
            <p className="text-xs text-slate-500">Закриті + IRAC + Есе</p>
          </div>
        </div>

        {/* Diagnostic GR1–GR3 Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse border border-slate-200 dark:border-[#2B3440]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#0E1116] text-left">
                <th className="p-2.5 border border-slate-200 dark:border-[#2B3440]">Група результатів</th>
                <th className="p-2.5 border border-slate-200 dark:border-[#2B3440]">Набрано</th>
                <th className="p-2.5 border border-slate-200 dark:border-[#2B3440]">Частка</th>
                <th className="p-2.5 border border-slate-200 dark:border-[#2B3440]">Діагностичний рівень</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  { code: 'ГР1', label: 'Час, простір, взаємозв’язки', val: totals.gr1Total },
                  { code: 'ГР2', label: 'Робота з правовою інформацією', val: totals.gr2Total },
                  { code: 'ГР3', label: 'Громадянська позиція, захист прав', val: totals.gr3Total },
                ] as const
              ).map((row) => (
                <tr key={row.code}>
                  <td className="p-2.5 border border-slate-200 dark:border-[#2B3440]">
                    <strong>{row.code}</strong> ({row.label})
                  </td>
                  <td className="p-2.5 border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums font-semibold">
                    {row.val} / 16
                  </td>
                  <td className="p-2.5 border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums">
                    {Math.round((row.val / 16) * 100)}%
                  </td>
                  <td className="p-2.5 border border-slate-200 dark:border-[#2B3440]">
                    {getGrLevel(row.val)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 1: AUTO-GRADED BLOCKS I–III BREAKDOWN */}
      <section className="print-surface bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
          1. Результати автоперевірки (Блоки I–III: {autoDetail.total} / 30 б.)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse border border-slate-200 dark:border-[#2B3440]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#0E1116] text-left">
                <th className="p-2 border border-slate-200 dark:border-[#2B3440]">№</th>
                <th className="p-2 border border-slate-200 dark:border-[#2B3440]">ГР</th>
                <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Відповідь учня</th>
                <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Еталон</th>
                <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Бал</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {variant.mcq.map((q) => {
                const u = submission.answers.mcq[String(q.n)] || '—';
                const pts = autoDetail.details.mcq[String(q.n)] ?? 0;
                return (
                  <tr key={q.n}>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.n}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.gr}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{u}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-semibold">{q.ans}</td>
                    <td
                      className={`p-2 border border-slate-200 dark:border-[#2B3440] font-bold ${
                        pts ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {pts}/1
                    </td>
                  </tr>
                );
              })}
              {variant.tf.map((q) => {
                const u = submission.answers.tf[String(q.n)] || '—';
                const pts = autoDetail.details.tf[String(q.n)] ?? 0;
                return (
                  <tr key={q.n}>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.n}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.gr}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{u}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-semibold">{q.ans}</td>
                    <td
                      className={`p-2 border border-slate-200 dark:border-[#2B3440] font-bold ${
                        pts ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {pts}/1
                    </td>
                  </tr>
                );
              })}
              {variant.matching.map((q) => {
                const uMap = submission.answers.matching[String(q.n)] || {};
                const uStr = [1, 2, 3, 4].map((k) => `${k}-${uMap[String(k)] || '—'}`).join(', ');
                const aStr = ([1, 2, 3, 4] as const).map((k) => `${k}-${q.ans[k]}`).join(', ');
                const pts = autoDetail.details.matching[String(q.n)] ?? 0;
                return (
                  <tr key={q.n}>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.n}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q.gr}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{uStr}</td>
                    <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-semibold">{aStr}</td>
                    <td
                      className={`p-2 border border-slate-200 dark:border-[#2B3440] font-bold ${
                        pts === 4 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {pts}/4
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 2: BLOCK IV IRAC RUBRIC GRADING (10 POINTS) */}
      <section className="print-surface print-avoid-break bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
            2. Рубричне оцінювання Блоку IV — Кейс IRAC (Завдання № 22)
          </h3>
          <span className="font-mono tabular-nums text-sm font-bold text-[#4338CA] dark:text-[#E0A83B]">
            {totals.iracTotal} / 10 б.
          </span>
        </div>

        <div className="no-print p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] text-sm space-y-2">
          <p className="text-slate-700 dark:text-[#D1D5DB]">
            <strong>Умова:</strong> {variant.irac.text}
          </p>
          <div className="pt-2 border-t border-slate-200 dark:border-[#2B3440] space-y-1 text-xs sm:text-sm text-slate-700 dark:text-[#D1D5DB]">
            <p className="font-bold text-[#4338CA] dark:text-[#E0A83B]">Еталонна модель IRAC:</p>
            <p><strong>I:</strong> {variant.irac.model.issue}</p>
            <p><strong>R:</strong> {variant.irac.model.rule}</p>
            <p><strong>A:</strong> {variant.irac.model.analysis}</p>
            <p><strong>C:</strong> {variant.irac.model.conclusion}</p>
          </div>
        </div>

        {/* Student's IRAC answers */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse border border-slate-200 dark:border-[#2B3440]">
            <tbody>
              {(
                [
                  { k: 'issue', label: 'I (Issue)' },
                  { k: 'rule', label: 'R (Rule)' },
                  { k: 'analysis', label: 'A (Analysis)' },
                  { k: 'conclusion', label: 'C (Conclusion)' },
                ] as const
              ).map((row) => (
                <tr key={row.k}>
                  <th className="p-2.5 border border-slate-200 dark:border-[#2B3440] bg-[#F8FAFC] dark:bg-[#0E1116] text-left w-36 align-top">
                    {row.label}
                  </th>
                  <td className="p-2.5 border border-slate-200 dark:border-[#2B3440] whitespace-pre-wrap">
                    {submission.answers.irac[row.k] || 'Не заповнено'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rubric Selectors */}
        <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
          {IRAC_RUBRIC_DESCRIPTORS.map((desc) => (
            <div
              key={desc.key}
              className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <label
                  htmlFor={`rubric_${desc.key}`}
                  className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F3F4F6]"
                >
                  {desc.label} ({desc.gr})
                </label>
                <select
                  id={`rubric_${desc.key}`}
                  value={rubric[desc.key]}
                  onChange={(e) =>
                    setRubric((prev) => ({
                      ...prev,
                      [desc.key]: Number(e.target.value),
                    }))
                  }
                  className="w-20 shrink-0 px-2 py-1 text-sm font-mono font-bold rounded-md border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#161B22]"
                >
                  {Array.from({ length: desc.max + 1 }, (_, i) => i).map((val) => (
                    <option key={val} value={val}>
                      {val} / {desc.max}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] leading-relaxed">
                {desc.full}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: BLOCK V OPEN ANALYTICAL QUESTION (8 POINTS) */}
      <section className="print-surface print-avoid-break bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
            3. Рубричне оцінювання Блоку V — Проблемне запитання (Завдання № 23)
          </h3>
          <span className="font-mono tabular-nums text-sm font-bold text-[#4338CA] dark:text-[#E0A83B]">
            {totals.openTotal} / 8 б.
          </span>
        </div>

        <div className="no-print p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] text-sm space-y-2">
          <p><strong>Запитання:</strong> {variant.open.text}</p>
          <p className="pt-2 border-t border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#D1D5DB]">
            <strong className="text-[#4338CA] dark:text-[#E0A83B]">Еталонні орієнтири:</strong>{' '}
            {variant.open.model}
          </p>
        </div>

        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-sm whitespace-pre-wrap">
          {submission.answers.open || 'Відповідь відсутня'}
        </div>

        <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
          {OPEN_RUBRIC_DESCRIPTORS.map((desc) => (
            <div
              key={desc.key}
              className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <label
                  htmlFor={`rubric_${desc.key}`}
                  className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F3F4F6]"
                >
                  {desc.label} ({desc.gr})
                </label>
                <select
                  id={`rubric_${desc.key}`}
                  value={rubric[desc.key]}
                  onChange={(e) =>
                    setRubric((prev) => ({
                      ...prev,
                      [desc.key]: Number(e.target.value),
                    }))
                  }
                  className="w-20 shrink-0 px-2 py-1 text-sm font-mono font-bold rounded-md border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#161B22]"
                >
                  {Array.from({ length: desc.max + 1 }, (_, i) => i).map((val) => (
                    <option key={val} value={val}>
                      {val} / {desc.max}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] leading-relaxed">
                {desc.full}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: TEACHER COMMENT, SIGNATURES & DANGER RESET */}
      <section className="print-surface print-avoid-break bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
          4. Коментар учителя та підпис протоколу
        </h3>

        <div className="no-print space-y-2">
          <label htmlFor="teacher-comment" className="block text-sm font-semibold text-slate-700 dark:text-[#D1D5DB]">
            Формувальний коментар і рекомендації учню (відобразиться в кабінеті учня та протоколі A4):
          </label>
          <textarea
            id="teacher-comment"
            rows={4}
            maxLength={2000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Відзначте сильні сторони аналізу IRAC та сформулюйте поради щодо подолання освітніх втрат..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6]"
          />
        </div>

        {comment && (
          <p className="print-only text-sm whitespace-pre-wrap">
            <strong>Коментар учителя:</strong> {comment}
          </p>
        )}

        <div className="print-only pt-8 flex items-center justify-between text-sm">
          <span>Учитель правознавства: _______________________</span>
          <span>Дата перевірки: {new Date().toLocaleDateString('uk-UA')}</span>
        </div>

        <p className="print-only text-[10px] text-slate-500 pt-4 border-t border-slate-200">
          {LICENSE_INFO.protocolNotice}
        </p>

        {/* Danger Zone: Reset Attempt */}
        {onResetAttempt && (
          <div className="no-print pt-4 border-t border-slate-200 dark:border-[#2B3440] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              У разі поважної причини (напр., повторне оцінювання) учитель може скинути спробу учня.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Скинути спробу</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={() => void onResetAttempt()}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                >
                  Підтвердити видалення запису
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
