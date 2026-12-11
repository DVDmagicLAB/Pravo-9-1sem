/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Етап 1: Стартовий екран із компактним планом дій, умовами оцінювання,
 * авторизацією Google (або автономним режимом), профілем учня та двома кнопками дії.
 */

import type { User } from 'firebase/auth';
import { ArrowRight, BookOpen, CheckCircle2, LogIn, RotateCcw, ShieldCheck } from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import {
  CLASS_OPTIONS,
  STUDY_FORM_OPTIONS,
  type ClassNameOption,
  type StudyForm,
  type VariantId,
} from '../types/diagnostic';

export interface SavedDraftPreview {
  studentName: string;
  classNameValue: ClassNameOption;
  studyForm: StudyForm;
  variantId: VariantId;
  updatedAt: string;
  answeredCount: number;
}

interface StartScreenProps {
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  onSignIn: () => void;
  offlineMode: boolean;
  onToggleOfflineMode: (enabled: boolean) => void;
  fullName: string;
  onFullNameChange: (val: string) => void;
  classNameValue: ClassNameOption;
  onClassNameChange: (val: ClassNameOption) => void;
  studyForm: StudyForm;
  onStudyFormChange: (val: StudyForm) => void;
  timerMinutes: 45 | 60;
  validationError: string | null;
  savingProfile: boolean;
  savedDraft: SavedDraftPreview | null;
  onResumeDraft: () => void;
  onClearDraft: () => void;
  onStartExam: () => void;
  onOpenTheory: () => void;
  existingSubmissionStatus: 'none' | 'submitted' | 'graded';
  onViewExistingResult: () => void;
}

export function StartScreen({
  user,
  authLoading,
  authError,
  onSignIn,
  offlineMode,
  onToggleOfflineMode,
  fullName,
  onFullNameChange,
  classNameValue,
  onClassNameChange,
  studyForm,
  onStudyFormChange,
  timerMinutes,
  validationError,
  savingProfile,
  savedDraft,
  onResumeDraft,
  onClearDraft,
  onStartExam,
  onOpenTheory,
  existingSubmissionStatus,
  onViewExistingResult,
}: StartScreenProps) {
  const canSubmitProfile = Boolean(user || offlineMode);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Unfinished Draft Resume Banner */}
      {savedDraft && existingSubmissionStatus === 'none' && (
        <div className="mb-8 p-4 sm:p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
              Знайдено збережену незавершену спробу
            </p>
            <p className="text-sm text-amber-800 dark:text-amber-300/90">
              Учень: {savedDraft.studentName} · {savedDraft.classNameValue} · {savedDraft.studyForm} · Варіант{' '}
              {savedDraft.variantId} · Заповнено{' '}
              <span className="font-mono tabular-nums font-semibold">{savedDraft.answeredCount}/23</span> · Оновлено{' '}
              {new Date(savedDraft.updatedAt).toLocaleString('uk-UA')}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResumeDraft}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Продовжити роботу</span>
            </button>
            <button
              type="button"
              onClick={onClearDraft}
              className="px-3.5 py-2 text-sm font-semibold rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
            >
              Очистити
            </button>
          </div>
        </div>
      )}

      {/* Existing Cloud Submission Notice */}
      {existingSubmissionStatus !== 'none' && (
        <div className="mb-8 p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              {existingSubmissionStatus === 'graded'
                ? 'Вашу семестрову роботу вже перевірено та оцінено вчителем'
                : 'Вашу діагностичну роботу вже зафіксовано в журналі'}
            </p>
            <p className="text-sm text-emerald-800 dark:text-emerald-300/90">
              У межах одного оцінювання передбачено 1 фіксовану спробу. Ви можете переглянути свій результат або повторити матеріал у Студії теорії.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewExistingResult}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#0E1116] dark:hover:bg-emerald-400 transition-colors shrink-0 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Переглянути результат</span>
          </button>
        </div>
      )}

      {/* Two-column balanced layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Concise Title, 4-Step Action Plan & Key Conditions */}
        <section className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-[#9CA3AF]">
              {LICENSE_INFO.subject} · {LICENSE_INFO.sectionTitle} · {LICENSE_INFO.academicYear}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6] leading-tight">
              Семестрова діагностична робота з правознавства
            </h1>
            <p className="text-base text-slate-600 dark:text-[#9CA3AF] max-w-[65ch]">
              Охоплює Теми 1–7 та Практикум 1 ({LICENSE_INFO.textbookRef}). Єдина семестрова оцінка за 12-бальною шкалою та діагностичний профіль ГР1–ГР3 відповідно до чинних вимог МОН України.
            </p>
          </div>

          {/* Compact Numbered 4-Step Plan */}
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
              План дій учня
            </h2>
            <ol className="space-y-3.5 text-sm sm:text-[15px] text-slate-700 dark:text-[#D1D5DB]">
              <li className="flex items-start gap-3">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B] pt-0.5 shrink-0">
                  01.
                </span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Авторизуйтеся та заповніть профіль</strong> — увійдіть через Google для збереження в журналі вчителя (або оберіть автономний режим із вивантаженням файлу <span className="font-mono text-xs">.json</span>).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B] pt-0.5 shrink-0">
                  02.
                </span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Повторіть теорію за бажанням</strong> — відкрийте Студію теорії з 5 конспектами, тренажером правової кваліфікації 2026 року та словником або одразу переходьте до роботи.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B] pt-0.5 shrink-0">
                  03.
                </span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Виконайте 23 завдання (48 балів)</strong> — 12 тестів, 6 тверджень «Так / Ні», 3 відповідності (30 б. автоперевірка), юридичний кейс IRAC (10 б.) та відкрите питання (8 б.).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B] pt-0.5 shrink-0">
                  04.
                </span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Отримайте результат і протокол</strong> — автобали доступні миттєво, а після перевірки відкритих завдань вчителем з’явиться офіційна оцінка (1–12 б.) та профіль ГР1–ГР3.
                </span>
              </li>
            </ol>
          </div>

          {/* Expanded Academic Integrity Card */}
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-[#F3F4F6]">
                <ShieldCheck className="w-5 h-5 text-[#4338CA] dark:text-[#E0A83B] shrink-0" />
                <h2 className="font-display text-lg font-bold">
                  Академічна доброчесність
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                Діагностична робота виконується самостійно та чесно, щоб відобразити реальний рівень правових знань і вмінь без зайвого стресу. Перед початком учень підтверджує коротку декларацію доброчесності.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Самостійність без ШІ та підказок
                </p>
                <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                  Робота виконується без підручника, пошукових систем, сторонніх підказок та інструментів штучного інтелекту.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Закрита Студія теорії під час тесту
                </p>
                <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                  На час виконання роботи доступ до теоретичних матеріалів автоматично зачиняється і знову відкривається після здачі.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Власні формулювання у відкритих завданнях
                </p>
                <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                  У юридичному кейсі IRAC та відкритому питанні вимкнено вставку й перетягування тексту — відповідь пишеться власними словами.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Індивідуальний варіант і прозорий протокол
                </p>
                <p className="text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                  Один із 5 варіантів і порядок опцій формуються індивідуально, а в протоколі вчителя фіксуються спроби вставки та виходи з вкладки.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right column: Auth + Profile Form + 2 Action Buttons */}
        <aside className="lg:col-span-5 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
              Профіль учня
            </h2>
            <p className="text-sm text-slate-500 dark:text-[#9CA3AF]">
              Заповніть дані для формування офіційного протоколу оцінювання.
            </p>
          </div>

          {/* Auth block */}
          {user ? (
            <div className="space-y-2">
              <div className="p-3.5 rounded-lg bg-[#EEF2FF] dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440] text-sm">
                <p className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Увійшли через Google
                </p>
                <p className="text-xs text-slate-600 dark:text-[#9CA3AF] truncate mt-0.5">
                  {user.email} · Хмарне збереження в журналі вчителя активне
                </p>
              </div>
              {authError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{authLoading ? 'Підключення...' : 'Увійти через Google (рекомендовано)'}</span>
              </button>

              <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1C232D] border border-slate-200 dark:border-[#2B3440] cursor-pointer text-xs sm:text-sm">
                <input
                  type="checkbox"
                  checked={offlineMode}
                  onChange={(e) => onToggleOfflineMode(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#4338CA] focus:ring-[#4338CA]"
                />
                <span className="text-slate-700 dark:text-[#D1D5DB]">
                  <strong className="font-semibold text-slate-900 dark:text-[#F3F4F6]">
                    Автономний режим (без Google)
                  </strong>{' '}
                  — збереження результату у файл <span className="font-mono">.json</span> для передачі вчителю.
                </span>
              </label>

              {authError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}
            </div>
          )}

          {/* Profile fields */}
          <div className="space-y-4 pt-1 border-t border-slate-200 dark:border-[#2B3440]">
            <div>
              <label
                htmlFor="student-fullname"
                className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6] mb-1.5"
              >
                Прізвище, ім’я, по батькові *
              </label>
              <input
                id="student-fullname"
                type="text"
                maxLength={140}
                value={fullName}
                onChange={(e) => onFullNameChange(e.target.value)}
                placeholder="Наприклад: Коваленко Софія Олегівна"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4338CA] dark:focus:ring-[#E0A83B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="student-class"
                  className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6] mb-1.5"
                >
                  Клас
                </label>
                <select
                  id="student-class"
                  value={classNameValue}
                  onChange={(e) => onClassNameChange(e.target.value as ClassNameOption)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 focus:ring-[#4338CA] dark:focus:ring-[#E0A83B]"
                >
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="student-study-form"
                  className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6] mb-1.5"
                >
                  Форма навчання
                </label>
                <select
                  id="student-study-form"
                  value={studyForm}
                  onChange={(e) => onStudyFormChange(e.target.value as StudyForm)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 focus:ring-[#4338CA] dark:focus:ring-[#E0A83B]"
                >
                  {STUDY_FORM_OPTIONS.map((form) => (
                    <option key={form} value={form}>
                      {form}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {validationError && (
              <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
                {validationError}
              </p>
            )}

            {/* Two clear buttons per Blueprint §4 */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={savingProfile || existingSubmissionStatus !== 'none'}
                onClick={onStartExam}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] disabled:opacity-50 dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
              >
                <span>{savingProfile ? 'Збереження профілю...' : 'Почати роботу'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              {!canSubmitProfile && existingSubmissionStatus === 'none' && (
                <p className="text-xs text-center text-slate-500 dark:text-[#9CA3AF]">
                  Для старту увійдіть через Google або позначте автономний режим вище.
                </p>
              )}

              <button
                type="button"
                onClick={onOpenTheory}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Студія теорії (за бажанням)</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
