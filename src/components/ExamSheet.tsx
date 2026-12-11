/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Етап 3: Бланк діагностичної роботи (5 блоків, 23 завдання, 48 балів):
 * - Перемикач розміру шрифту А- / А / А+
 * - Детерміноване перемішування варіантів відповідей (PRNG)
 * - Заборона вставки у відкритих полях (IRAC + Есе) + тихий трекер фокусу
 * - Трирівневе попередження при здачі (дозволена чесна здача порожньої роботи на 0 б.)
 * - Двоконтурне резервне збереження JSON + панель аварійного збереження при збої хмари
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Download, RefreshCw, Send } from 'lucide-react';
import { VARIANTS_DATA } from '../data/variantsData';
import type {
  ExamAnswers,
  ExamTextScale,
  IracAnswer,
  MatchLetter,
  McqLetter,
  StudyForm,
  TfValue,
  VariantId,
} from '../types/diagnostic';
import { getShuffledMcqOptions } from '../utils/prng';
import { countAnsweredTasks, countWords, getSubmissionWarningTier } from '../utils/scoring';

interface ExamSheetProps {
  seedUid: string;
  studentName: string;
  classNameValue: string;
  studyForm: StudyForm;
  variantId: VariantId;
  variantCode: string;
  timerMinutes: 45 | 60;
  secondsLeft: number;
  answers: ExamAnswers;
  textScale: ExamTextScale;
  onChangeTextScale: (scale: ExamTextScale) => void;
  onUpdateMcq: (n: number, val: McqLetter) => void;
  onUpdateTf: (n: number, val: TfValue) => void;
  onUpdateMatch: (n: number, row: number, val: MatchLetter | '') => void;
  onUpdateIrac: (field: keyof IracAnswer, val: string) => void;
  onUpdateOpen: (val: string) => void;
  onPasteBlocked: () => void;
  onLogAwayPeriod: (awaySecs: number) => void;
  onDownloadBackupJson: () => void;
  onSubmitWork: () => Promise<void>;
  submitting: boolean;
  submitError: string | null;
}

const GR_LABEL: Record<string, string> = {
  GR1: 'ГР1',
  GR2: 'ГР2',
  GR3: 'ГР3',
};

export function ExamSheet({
  seedUid,
  studentName,
  classNameValue,
  studyForm,
  variantId,
  variantCode,
  timerMinutes,
  secondsLeft,
  answers,
  textScale,
  onChangeTextScale,
  onUpdateMcq,
  onUpdateTf,
  onUpdateMatch,
  onUpdateIrac,
  onUpdateOpen,
  onPasteBlocked,
  onLogAwayPeriod,
  onDownloadBackupJson,
  onSubmitWork,
  submitting,
  submitError,
}: ExamSheetProps) {
  const variant = VARIANTS_DATA[variantId];
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const awayStartedAtRef = useRef<number | null>(null);

  const progress = useMemo(() => countAnsweredTasks(answers), [answers]);
  const warningTier = useMemo(() => getSubmissionWarningTier(answers), [answers]);

  // Silent focus/visibility tracker (>= 2s away logged without interrupting student)
  useEffect(() => {
    const startAway = () => {
      if (awayStartedAtRef.current === null) {
        awayStartedAtRef.current = Date.now();
      }
    };
    const endAway = () => {
      if (awayStartedAtRef.current !== null) {
        const elapsedSec = Math.round((Date.now() - awayStartedAtRef.current) / 1000);
        awayStartedAtRef.current = null;
        if (elapsedSec >= 2) {
          onLogAwayPeriod(elapsedSec);
        }
      }
    };

    const handleVisibility = () => {
      if (document.hidden) startAway();
      else endAway();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', startAway);
    window.addEventListener('focus', endAway);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', startAway);
      window.removeEventListener('focus', endAway);
    };
  }, [onLogAwayPeriod]);

  const handleBlockedPaste = (e: React.ClipboardEvent | React.DragEvent) => {
    e.preventDefault();
    onPasteBlocked();
    setPasteHint('Вставку тексту вимкнено для відкритих завдань — напишіть відповідь своїми словами.');
    window.setTimeout(() => setPasteHint(null), 4000);
  };

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(Math.max(0, secondsLeft) / 60);
    const secs = Math.max(0, secondsLeft) % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const isTimerUrgent = secondsLeft <= 300;
  const pct = Math.round((progress.answeredCount / progress.totalTasks) * 100);

  return (
    <div
      className="exam-sheet max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
      data-scale={textScale}
    >
      {/* Compact Status & Typography Bar */}
      <div className="no-print bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#F3F4F6]">
              <span>Варіант {variantId}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#2B3440]">·</span>
              <span>{studentName}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#2B3440]">·</span>
              <span className="font-mono text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
                {variantCode}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              {classNameValue} · {studyForm} · Заповнено{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-[#F3F4F6]">
                {progress.answeredCount} / {progress.totalTasks}
              </span>{' '}
              · Автозбереження активне
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Timer */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-mono tabular-nums font-semibold ${
                isTimerUrgent
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                  : 'bg-[#F8FAFC] dark:bg-[#0E1116] border-slate-200 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formattedTimer}</span>
            </div>

            {/* Adaptive Typography Scale Switcher (А- / А / А+) */}
            <div
              role="group"
              aria-label="Розмір тексту бланку"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]"
            >
              {(
                [
                  { id: 'sm', label: 'А-' },
                  { id: 'md', label: 'А' },
                  { id: 'lg', label: 'А+' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTextScale(item.id)}
                  aria-pressed={textScale === item.id}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    textScale === item.id
                      ? 'bg-[#4338CA] text-white dark:bg-[#E0A83B] dark:text-[#0E1116]'
                      : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Progress Line */}
        <div className="h-1.5 w-full bg-slate-100 dark:bg-[#0E1116] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#4338CA] dark:bg-[#E0A83B] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* BLOCK I: 12 MCQ */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-200 dark:border-[#2B3440] pb-3 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Автоматична перевірка · 12 завдань × 1 бал = 12 балів
          </p>
          <h2 className="exam-title-text font-display font-bold text-slate-900 dark:text-[#F3F4F6]">
            Блок I. Тестові завдання з вибором однієї правильної відповіді
          </h2>
        </div>

        <div className="space-y-5">
          {variant.mcq.map((q) => {
            const shuffled = getShuffledMcqOptions(seedUid, variantId, q.n, q.opts);
            const selected = answers.mcq[String(q.n)] || '';

            return (
              <div
                key={q.n}
                role="group"
                aria-labelledby={`mcq-title-${q.n}`}
                className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116]/70 border border-slate-200/80 dark:border-[#2B3440] space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#9CA3AF]">
                  <span className="font-mono tabular-nums font-semibold">
                    Завдання № {q.n} · 1 бал
                  </span>
                  <span>
                    {q.topic} · {GR_LABEL[q.gr]}
                  </span>
                </div>

                <p
                  id={`mcq-title-${q.n}`}
                  className="exam-base-text font-semibold text-slate-900 dark:text-[#F3F4F6] max-w-[72ch]"
                >
                  {q.t}
                </p>

                <div className="space-y-2 pt-1">
                  {shuffled.map((opt) => {
                    const isChecked = selected === opt.canonicalKey;
                    return (
                      <label
                        key={opt.canonicalKey}
                        className={`flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-[#EEF2FF] dark:bg-[#1C232D] border-[#4338CA] dark:border-[#E0A83B]'
                            : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-[#2B3440] hover:border-slate-400 dark:hover:border-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`mcq_${q.n}`}
                          value={opt.canonicalKey}
                          checked={isChecked}
                          onChange={() => onUpdateMcq(q.n, opt.canonicalKey)}
                          className="mt-1 h-4 w-4 text-[#4338CA] dark:text-[#E0A83B] focus:ring-[#4338CA]"
                        />
                        <span className="exam-option-text text-slate-800 dark:text-[#F3F4F6]">
                          <strong className="font-mono mr-1.5">{opt.displayLetter})</strong>
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOCK II: 6 TRUE / FALSE */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-200 dark:border-[#2B3440] pb-3 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Автоматична перевірка · 6 завдань × 1 бал = 6 балів
          </p>
          <h2 className="exam-title-text font-display font-bold text-slate-900 dark:text-[#F3F4F6]">
            Блок II. Твердження «Так / Ні»
          </h2>
        </div>

        <div className="space-y-4">
          {variant.tf.map((q) => {
            const selected = answers.tf[String(q.n)] || '';
            return (
              <div
                key={q.n}
                role="group"
                aria-labelledby={`tf-title-${q.n}`}
                className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116]/70 border border-slate-200/80 dark:border-[#2B3440] space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9CA3AF]">
                  <span className="font-mono tabular-nums font-semibold">
                    Завдання № {q.n} · 1 бал
                  </span>
                  <span>{GR_LABEL[q.gr]}</span>
                </div>

                <p
                  id={`tf-title-${q.n}`}
                  className="exam-base-text font-semibold text-slate-900 dark:text-[#F3F4F6] max-w-[72ch]"
                >
                  {q.t}
                </p>

                <div className="grid grid-cols-2 gap-3 max-w-sm pt-1">
                  {(['Так', 'Ні'] as const).map((val) => {
                    const isChecked = selected === val;
                    return (
                      <label
                        key={val}
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border font-semibold transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-[#EEF2FF] dark:bg-[#1C232D] border-[#4338CA] dark:border-[#E0A83B] text-[#4338CA] dark:text-[#E0A83B]'
                            : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#D1D5DB] hover:border-slate-400'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`tf_${q.n}`}
                          value={val}
                          checked={isChecked}
                          onChange={() => onUpdateTf(q.n, val)}
                          className="h-4 w-4 text-[#4338CA]"
                        />
                        <span className="exam-option-text">{val}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOCK III: 3 MATCHING TASKS */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-200 dark:border-[#2B3440] pb-3 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Автоматична перевірка · 3 завдання × 4 пари (4 бали кожне) = 12 балів · 1 літера зайва
          </p>
          <h2 className="exam-title-text font-display font-bold text-slate-900 dark:text-[#F3F4F6]">
            Блок III. Встановлення відповідності
          </h2>
        </div>

        <div className="space-y-5">
          {variant.matching.map((q) => {
            const savedMap = answers.matching[String(q.n)] || {};
            return (
              <div
                key={q.n}
                className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116]/70 border border-slate-200/80 dark:border-[#2B3440] space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9CA3AF]">
                  <span className="font-mono tabular-nums font-semibold">
                    Завдання № {q.n} · 4 бали
                  </span>
                  <span>{GR_LABEL[q.gr]}</span>
                </div>

                <p className="exam-base-text font-semibold text-slate-900 dark:text-[#F3F4F6] max-w-[72ch]">
                  {q.title}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                  <div className="space-y-2.5">
                    {q.left.map((item, idx) => {
                      const rowNum = idx + 1;
                      const currentVal = savedMap[String(rowNum)] || '';
                      return (
                        <div
                          key={item}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440]"
                        >
                          <label
                            htmlFor={`match_${q.n}_${rowNum}`}
                            className="exam-option-text text-slate-800 dark:text-[#F3F4F6]"
                          >
                            {item}
                          </label>
                          <select
                            id={`match_${q.n}_${rowNum}`}
                            value={currentVal}
                            onChange={(e) =>
                              onUpdateMatch(q.n, rowNum, e.target.value as MatchLetter | '')
                            }
                            className="w-20 shrink-0 px-2.5 py-1.5 text-sm font-mono font-semibold rounded-md border border-slate-300 dark:border-[#2B3440] bg-[#F8FAFC] dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6]"
                          >
                            <option value="">—</option>
                            {(['А', 'Б', 'В', 'Г', 'Д'] as const).map((letter) => (
                              <option key={letter} value={letter}>
                                {letter}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3.5 rounded-lg bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] space-y-2">
                    {q.right.map((desc) => (
                      <p key={desc} className="exam-lead-text text-slate-700 dark:text-[#D1D5DB]">
                        {desc}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOCK IV: IRAC LEGAL CASE (10 POINTS) */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-200 dark:border-[#2B3440] pb-3 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Перевірка вчителем за рубрикою · Завдання № {variant.irac.n} · {variant.irac.topic} · ГР2 (6 б.) + ГР3 (4 б.) = 10 балів
          </p>
          <h2 className="exam-title-text font-display font-bold text-slate-900 dark:text-[#F3F4F6]">
            Блок IV. Аналіз юридичної ситуації за алгоритмом IRAC
          </h2>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-[#EEF2FF]/60 dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440]">
          <p className="exam-base-text text-slate-900 dark:text-[#F3F4F6] max-w-[72ch]">
            {variant.irac.text}
          </p>
        </div>

        {pasteHint && (
          <div
            role="status"
            className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-sm text-amber-900 dark:text-amber-200"
          >
            {pasteHint}
          </div>
        )}

        <div className="space-y-4">
          {(
            [
              {
                key: 'issue' as const,
                label: '1. I (Issue) — Сформулюйте правову проблему (0–2 б., ГР2)',
                placeholder: 'Які саме правові питання потрібно вирішити в цій ситуації?',
                maxLength: 2000,
              },
              {
                key: 'rule' as const,
                label: '2. R (Rule) — Наведіть норми права / статті законів (0–2 б., ГР2)',
                placeholder: 'Які положення Конституції України, КК України чи КУпАП регулюють ситуацію?',
                maxLength: 2000,
              },
              {
                key: 'analysis' as const,
                label: '3. A (Analysis) — Застосуйте норму до фактів ситуації (0–3 б., ГР2 + ГР3)',
                placeholder: 'Зіставте конкретні факти (вік, сума, дата, дії кожного учасника) із вимогами закону...',
                maxLength: 3000,
              },
              {
                key: 'conclusion' as const,
                label: '4. C (Conclusion) — Правовий висновок і модель правомірної поведінки (0–3 б., ГР3)',
                placeholder: 'Підсумковий вердикт та практичний алгоритм законного захисту прав...',
                maxLength: 2000,
              },
            ] as const
          ).map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label
                htmlFor={`irac_${field.key}`}
                className="block exam-lead-text font-semibold text-slate-800 dark:text-[#F3F4F6]"
              >
                {field.label}
              </label>
              <textarea
                id={`irac_${field.key}`}
                rows={3}
                maxLength={field.maxLength}
                value={answers.irac[field.key]}
                onChange={(e) => onUpdateIrac(field.key, e.target.value)}
                onPaste={handleBlockedPaste}
                onDrop={handleBlockedPaste}
                placeholder={field.placeholder}
                className="w-full px-3.5 py-2.5 exam-option-text rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4338CA] dark:focus:ring-[#E0A83B]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* BLOCK V: OPEN ANALYTICAL QUESTION (8 POINTS) */}
      <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="border-b border-slate-200 dark:border-[#2B3440] pb-3 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Перевірка вчителем за рубрикою · Завдання № {variant.open.n} · ГР1 (4 б.) + ГР3 (4 б.) = 8 балів
          </p>
          <h2 className="exam-title-text font-display font-bold text-slate-900 dark:text-[#F3F4F6]">
            Блок V. Відкрите проблемно-аналітичне запитання
          </h2>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-[#EEF2FF]/60 dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440]">
          <p className="exam-base-text text-slate-900 dark:text-[#F3F4F6] max-w-[72ch]">
            {variant.open.text}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="open_essay"
            className="block exam-lead-text font-semibold text-slate-800 dark:text-[#F3F4F6]"
          >
            Ваша аргументована відповідь (рекомендовано 8–12 речень):
          </label>
          <textarea
            id="open_essay"
            rows={6}
            maxLength={5000}
            value={answers.open}
            onChange={(e) => onUpdateOpen(e.target.value)}
            onPaste={handleBlockedPaste}
            onDrop={handleBlockedPaste}
            placeholder="Розкрийте причинно-наслідкові зв’язки, сформулюйте громадянську позицію та наведіть щонайменше 2 приклади..."
            className="w-full px-3.5 py-2.5 exam-option-text rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4338CA] dark:focus:ring-[#E0A83B]"
          />
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF] font-mono tabular-nums">
            Слів: {countWords(answers.open)} · Вставку тексту вимкнено
          </p>
        </div>
      </section>

      {/* Cloud Submission Failure Fallback Panel (Blueprint §8.1) */}
      {submitError && (
        <div
          role="alert"
          className="p-5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-red-900 dark:text-red-200">
                Не вдалося надіслати роботу до хмарного журналу
              </p>
              <p className="text-sm text-red-800 dark:text-red-300">{submitError}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onDownloadBackupJson}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-white dark:bg-[#161B22] border border-red-300 dark:border-red-700 text-red-900 dark:text-red-200 hover:bg-red-100/60 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Завантажити резервну копію (JSON)</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void onSubmitWork()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Спробувати здати ще раз</span>
            </button>
          </div>
        </div>
      )}

      {/* Permanent Bottom Action Bar: Dual-Contour JSON Backup + Submit */}
      <div className="no-print bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onDownloadBackupJson}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Резервна копія (JSON)</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => setShowConfirmModal(true)}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-500 dark:text-[#0E1116] dark:hover:bg-emerald-400 transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>{submitting ? 'Фіксація роботи...' : 'Здати роботу на перевірку'}</span>
        </button>
      </div>

      {/* Three-Tier Submission Confirmation Modal (Blueprint §6.4) */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        >
          <div className="max-w-md w-full bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              {warningTier.tier === 'complete' ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1.5">
                <h3
                  id="submit-confirm-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]"
                >
                  {warningTier.tier === 'empty'
                    ? 'Увага: робота порожня! Усе одно здати?'
                    : warningTier.tier === 'partial'
                      ? 'Здати незавершену роботу?'
                      : 'Завершити і зафіксувати роботу?'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                  {warningTier.tier === 'empty'
                    ? 'Ви не заповнили жодного завдання. Порожня робота отримає 0 автобалів (оцінка 0 — «Не виконано»), а спроба є єдиною.'
                    : warningTier.tier === 'partial'
                      ? `Заповнено ${warningTier.answeredCount} із 23 завдань (пропущено ${warningTier.missingCount}). Після здачі редагування відповідей буде закрито.`
                      : 'Усі 23 завдання заповнено. Після підтвердження відповіді буде зафіксовано в журналі вчителя для перевірки відкритих завдань.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
              >
                Повернутися до завдань
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setShowConfirmModal(false);
                  await onSubmitWork();
                }}
                className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                  warningTier.tier === 'empty'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#0E1116]'
                }`}
              >
                {warningTier.tier === 'empty' ? 'Так, здати порожню роботу' : 'Підтвердити здачу'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
