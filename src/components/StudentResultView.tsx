/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Етап 4: Екран результату здачі для учня — показ автобалів (із 30),
 * статусу перевірки або підсумкової семестрової оцінки (0–12) із профілем ГР1–ГР3.
 */

import { BookOpen, CheckCircle2, Clock, Download, Printer, RotateCcw } from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import type { SubmissionRecord } from '../types/diagnostic';
import { getGrLevel } from '../utils/scoring';

interface StudentResultViewProps {
  submission: SubmissionRecord;
  isOfflineResult: boolean;
  onDownloadJson: () => void;
  onOpenTheory: () => void;
  onStartNewOffline?: () => void;
}

export function StudentResultView({
  submission,
  isOfflineResult,
  onDownloadJson,
  onOpenTheory,
  onStartNewOffline,
}: StudentResultViewProps) {
  const isGraded = submission.status === 'graded';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="print-surface bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-[#2B3440] pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {isGraded ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              <span>
                {isGraded
                  ? 'Офіційну семестрову оцінку виставлено'
                  : isOfflineResult
                    ? 'Автономну роботу завершено — передайте JSON-файл учителю'
                    : 'Роботу збережено в журналі · Очікує перевірки відкритих завдань'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F3F4F6]">
              Результат діагностичної роботи
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
              {submission.fullName} · {submission.className}
              {submission.studyForm ? ` · ${submission.studyForm}` : ''} · Варіант{' '}
              {submission.variantId} ·{' '}
              <span className="font-mono text-xs">{submission.integrity.variantCode}</span>
            </p>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
              Автоперевірка (Блоки I–III)
            </p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#4338CA] dark:text-[#E0A83B]">
              {submission.autoSummary.totalAuto} / 30
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF] font-mono tabular-nums">
              ГР1: {submission.autoSummary.gr1}/12 · ГР2: {submission.autoSummary.gr2}/10 · ГР3: {submission.autoSummary.gr3}/8
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
              Відкриті завдання (IRAC + Есе)
            </p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-[#F3F4F6]">
              {isGraded ? `${submission.openPoints} / 18` : 'Очікує'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              {isGraded ? 'Перевірено за рубриками' : 'Перевіряється вчителем'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
              Підсумкова оцінка (12-бальна)
            </p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {isGraded ? `${submission.finalGrade} / 12` : 'Очікує'}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
              {isGraded
                ? `${submission.finalLevel} (${submission.finalRaw}/48 б.)`
                : 'Після оцінювання Блоків IV–V'}
            </p>
          </div>
        </div>

        {/* GR1–GR3 Diagnostic Profile (shown after grading) */}
        {isGraded && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#2B3440]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
              Діагностичний профіль за групами результатів (ГР1–ГР3)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              {(
                [
                  { code: 'ГР1', title: 'Час, простір, взаємозв’язки', val: submission.gr1Total },
                  { code: 'ГР2', title: 'Робота з правовою інформацією', val: submission.gr2Total },
                  { code: 'ГР3', title: 'Громадянська позиція, захист прав', val: submission.gr3Total },
                ] as const
              ).map((g) => (
                <div
                  key={g.code}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-[#2B3440] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-[#F3F4F6]">{g.code}</span>
                    <span className="font-mono tabular-nums font-bold text-[#4338CA] dark:text-[#E0A83B]">
                      {g.val} / 16
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">{g.title}</p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-[#D1D5DB]">
                    Рівень: {getGrLevel(g.val)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Teacher Comment */}
        {isGraded && submission.teacherComment && (
          <div className="p-4 rounded-xl bg-[#EEF2FF]/60 dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440] space-y-1">
            <p className="text-xs font-bold text-[#4338CA] dark:text-[#E0A83B]">
              Коментар учителя правознавства
            </p>
            <p className="text-sm text-slate-800 dark:text-[#F3F4F6] whitespace-pre-wrap">
              {submission.teacherComment}
            </p>
          </div>
        )}

        {/* Next step guidance */}
        <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] text-sm text-slate-700 dark:text-[#D1D5DB] space-y-1">
          <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
            {isOfflineResult
              ? 'Наступний крок (автономний режим):'
              : 'Збереження копії та подальші дії:'}
          </p>
          <p>
            {isOfflineResult
              ? 'Завантажте файл результатів (.json) і надішліть його вчителю правознавства (Google Classroom, електронна пошта чи месенджер). Учитель імпортує файл у Панель вчителя, перевірить кейс IRAC та відкрите питання і сформує офіційний протокол.'
              : 'Вашу роботу вже зафіксовано в хмарному журналі вчителя. Рекомендуємо також зберегти власну резервну копію у форматі .json. Студія теорії знову відкрита для повторення.'}
          </p>
        </div>

        {/* Actions */}
        <div className="no-print flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onDownloadJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Завантажити копію результатів (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Роздрукувати копію</span>
          </button>

          <button
            type="button"
            onClick={onOpenTheory}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Відкрити Студію теорії</span>
          </button>

          {isOfflineResult && onStartNewOffline && (
            <button
              type="button"
              onClick={onStartNewOffline}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Нова автономна спроба</span>
            </button>
          )}
        </div>

        {/* Print Footer */}
        <p className="print-only text-xs text-slate-500 pt-4 border-t border-slate-200">
          {LICENSE_INFO.protocolNotice}
        </p>
      </section>
    </div>
  );
}
