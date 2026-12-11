/**
 * © 2026 ПравоДіагностика 9: Екстернат (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Контракт верхньої панелі (3 зони в 1 рядок) + рольове приховування Панелі вчителя
 * + службова смуга з 4-етапним маршрутом учня та перемикачем тем.
 */

import type { User } from 'firebase/auth';
import { Lock, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import type { StudentStep } from '../types/diagnostic';

interface TopBarProps {
  user: User | null;
  activeTab: 'student' | 'teacher';
  canAccessTeacherTab: boolean;
  onSelectTab: (tab: 'student' | 'teacher') => void;
  onSignIn: () => void;
  onSignOut: () => void;
  authLoading: boolean;
  studentStep: StudentStep;
  examLocked: boolean;
  onNavigateStep: (step: StudentStep) => void;
  hasResult: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: (next: 'light' | 'dark') => void;
  isArchiveMode?: boolean;
  onExitArchive?: () => void;
}

const STEPS: { id: StudentStep; shortLabel: string; label: string }[] = [
  { id: 1, shortLabel: '1. Профіль', label: '1. Профіль' },
  { id: 2, shortLabel: '2. Теорія', label: '2. Студія теорії (за бажанням)' },
  { id: 3, shortLabel: '3. Робота', label: '3. Діагностична робота' },
  { id: 4, shortLabel: '4. Результат', label: '4. Результат' },
];

export function TopBar({
  user,
  activeTab,
  canAccessTeacherTab,
  onSelectTab,
  onSignIn,
  onSignOut,
  authLoading,
  studentStep,
  examLocked,
  onNavigateStep,
  hasResult,
  theme,
  onToggleTheme,
  isArchiveMode = false,
  onExitArchive,
}: TopBarProps) {
  return (
    <div className="no-print sticky top-0 z-40">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white/95 dark:bg-[#161B22]/95 backdrop-blur border-b border-slate-200 dark:border-[#2B3440]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              if (isArchiveMode && onExitArchive) {
                onExitArchive();
              } else {
                onSelectTab('student');
              }
            }}
            className="font-display text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6] hover:text-[#4338CA] dark:hover:text-[#E0A83B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">{LICENSE_INFO.shortAppName}</span>
            <span className="hidden sm:inline">{LICENSE_INFO.appName}</span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav aria-label="Основна навігація" className="flex items-center gap-3 sm:gap-7">
            {isArchiveMode ? (
              <button
                type="button"
                onClick={onExitArchive}
                className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="sm:hidden">Основний режим</span>
                <span className="hidden sm:inline">Повернутися до основного режиму</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onSelectTab('student')}
                  className={`py-1 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'student'
                      ? 'border-[#4338CA] text-[#4338CA] dark:border-[#E0A83B] dark:text-[#E0A83B]'
                      : 'border-transparent text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  <span className="sm:hidden">Учень</span>
                  <span className="hidden sm:inline">Діагностика учня</span>
                </button>
                {canAccessTeacherTab && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('teacher')}
                    className={`py-1 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'teacher'
                        ? 'border-[#4338CA] text-[#4338CA] dark:border-[#E0A83B] dark:text-[#E0A83B]'
                        : 'border-transparent text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    <span className="sm:hidden">Вчитель</span>
                    <span className="hidden sm:inline">Панель вчителя</span>
                  </button>
                )}
              </>
            )}
          </nav>

          {/* Zone 3: Single compact Google auth action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={user.email || ''}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[72px] sm:max-w-[150px] truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Вийти'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Увійти</span>
                <span className="hidden sm:inline">Увійти Google</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Utility Sub-Bar: 4-step student route (left) + Light/Dark theme switch (right) */}
      <div className="bg-[#F8FAFC] dark:bg-[#12161D] border-b border-slate-200/80 dark:border-[#2B3440]/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 sm:gap-3 overflow-x-auto text-xs sm:text-sm">
            {!isArchiveMode && activeTab === 'student' ? (
              STEPS.map((step, idx) => {
                const isCurrent = studentStep === step.id;
                const isTheoryLocked = step.id === 2 && examLocked;
                const canClick =
                  (step.id === 1 && !examLocked) ||
                  (step.id === 2 && !examLocked) ||
                  (step.id === 3 && examLocked) ||
                  (step.id === 4 && hasResult);

                return (
                  <div key={step.id} className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-slate-300 dark:text-[#2B3440]">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!canClick}
                      onClick={() => canClick && onNavigateStep(step.id)}
                      className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'font-bold text-[#4338CA] dark:text-[#E0A83B]'
                          : canClick
                            ? 'font-medium text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6] cursor-pointer'
                            : 'font-normal text-slate-400 dark:text-[#5B6472] cursor-default'
                      }`}
                    >
                      {isTheoryLocked && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                      <span className="sm:hidden">{step.shortLabel}</span>
                      <span className="hidden sm:inline">{step.label}</span>
                    </button>
                  </div>
                );
              })
            ) : (
              <span className="text-xs sm:text-sm text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                {isArchiveMode
                  ? 'Автономний архівний режим · Перевірка та експорт без сервера'
                  : 'Кабінет учителя · Журнал робіт, рубрики IRAC та протоколи A4'}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Тема оформлення"
            className="flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#1C232D] shrink-0"
          >
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Світла</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#2B3440] text-[#F3F4F6] shadow-xs'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Темна</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
