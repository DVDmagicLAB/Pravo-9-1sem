/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * М’яка декларація академічної доброчесності перед переходом на Етап 3.
 */

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { StudyForm, VariantId } from '../types/diagnostic';

interface IntegrityPledgeModalProps {
  studentName: string;
  classNameValue: string;
  studyForm: StudyForm;
  variantId: VariantId;
  timerMinutes: 45 | 60;
  onConfirm: () => void;
  onCancel: () => void;
}

export function IntegrityPledgeModal({
  studentName,
  classNameValue,
  studyForm,
  variantId,
  timerMinutes,
  onConfirm,
  onCancel,
}: IntegrityPledgeModalProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pledge-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="max-w-lg w-full bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5 shadow-xl">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-[#4338CA] dark:text-[#E0A83B] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2
              id="pledge-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]"
            >
              Декларація академічної доброчесності
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Учень: {studentName} · {classNameValue} · {studyForm} · Варіант {variantId} ·{' '}
              {timerMinutes} хвилин
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 text-sm text-slate-700 dark:text-[#D1D5DB] list-disc pl-5">
          <li>
            Я виконую семестрову роботу <strong>самостійно</strong>, без підручника, пошукових систем, сторонніх підказок та інструментів штучного інтелекту.
          </li>
          <li>
            На час виконання роботи <strong>Студія теорії зачиняється</strong>, а вставка тексту у відкритих завданнях вимикається. Після здачі теорія знову відкриється.
          </li>
          <li>
            Усі відповіді <strong>автоматично зберігаються</strong> локально — у разі відключення світла або інтернету спробу можна безпечно продовжити з того самого місця.
          </li>
        </ul>

        <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#4338CA] focus:ring-[#4338CA]"
          />
          <span className="text-slate-800 dark:text-[#F3F4F6]">
            Я ознайомлений(-а) із критеріями оцінювання та зобов’язуюся виконати діагностичну роботу чесно і самостійно.
          </span>
        </label>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
          >
            Повернутися
          </button>
          <button
            type="button"
            disabled={!agreed}
            onClick={onConfirm}
            className="px-5 py-2 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] disabled:opacity-45 dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
          >
            Підтвердити і почати
          </button>
        </div>
      </div>
    </div>
  );
}
