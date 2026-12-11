/**
 * © 2026 ПравоДіагностика 9: Екстернат (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Етап 2: Інтерактивна студія теорії (за бажанням):
 * 5 мініуроків з ілюстраціями й самоперевірками, 2 інтерактивні правові тренажери,
 * словник термінів із живим пошуком та односторінкова шпаргалка IRAC.
 */

import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Scale, Search, Sparkles, XCircle } from 'lucide-react';
import { LEGAL_GLOSSARY, PYRAMID_LEVELS, THEORY_LESSONS } from '../data/theoryData';

interface TheoryStudioProps {
  onStartExam: () => void;
  onBackToStart: () => void;
  canStartExam: boolean;
}

type StudioTab = 'lessons' | 'trainers' | 'glossary' | 'cheatsheet';
type ScenarioType = 'theft' | 'hooliganism' | 'curfew' | 'retroactive';

export function TheoryStudio({ onStartExam, onBackToStart, canStartExam }: TheoryStudioProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('lessons');
  const [activeLessonId, setActiveLessonId] = useState(THEORY_LESSONS[0].id);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Trainer 1: 2026 Legal Qualification Simulator
  const [simAge, setSimAge] = useState<number>(15);
  const [simScenario, setSimScenario] = useState<ScenarioType>('theft');
  const [simAmount, setSimAmount] = useState<number>(4800);
  const [simLawChange, setSimLawChange] = useState<'softer' | 'harsher'>('softer');

  // Trainer 2: Interactive Legal Pyramid
  const [selectedPyramid, setSelectedPyramid] = useState<number>(1);

  // Glossary Search
  const [glossaryQuery, setGlossaryQuery] = useState('');

  const activeLesson = THEORY_LESSONS.find((l) => l.id === activeLessonId) || THEORY_LESSONS[0];

  const filteredGlossary = LEGAL_GLOSSARY.filter((item) => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.term.toLowerCase().includes(q) ||
      item.definition.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  // Compute live verdict for Trainer 1 (2026 Ukrainian legislation)
  const computeQualificationVerdict = () => {
    if (simScenario === 'theft') {
      const isCriminalAmount = simAmount > 3328;
      if (isCriminalAmount) {
        if (simAge >= 14) {
          return {
            category: 'Кримінальне правопорушення (ст. 185 КК України)',
            subject:
              simAge < 18
                ? `Особиста відповідальність неповнолітнього (${simAge} р., знижений вік з 14 років за ч. 2 ст. 22 КК)`
                : `Повна кримінальна відповідальність (${simAge} р.)`,
            norm: 'Ст. 51 КУпАП (поріг у 2026 р. — 3 328 грн = 2 НМДГ), ст. 185 КК України (в умовах воєнного стану — ч. 4 ст. 185 КК), ч. 2 ст. 22 КК, ст. 98, 101, 105 КК.',
            detail:
              simAge < 18
                ? `Сума ${simAmount.toLocaleString('uk-UA')} грн перевищує поріг 3 328 грн. За ст. 98 КК до неповнолітнього може застосовуватися пробаційний нагляд (1–2 р.) чи інші покарання без довічного ув’язнення або примусові заходи виховного характеру (ст. 105 КК).`
                : `Сума ${simAmount.toLocaleString('uk-UA')} грн перевищує поріг дрібного викрадення (3 328 грн), тому діяння кваліфікується за ст. 185 КК України.`,
            tone: 'danger' as const,
          };
        }
        return {
          category: 'Суспільно небезпечне діяння до досягнення віку відповідальності',
          subject: `Особа віком ${simAge} р. ще не є суб’єктом кримінальної відповідальності (поріг — 14 р.)`,
          norm: 'Ч. 2 ст. 22, ст. 97, 105 КК України; ч. 4 ст. 184 КУпАП.',
          detail:
            'До дитини можуть бути застосовані примусові заходи виховного характеру (з 11 років), а батьки несуть адміністративну (ст. 184 КУпАП) та цивільно-правову відповідальність за відшкодування шкоди.',
          tone: 'warn' as const,
        };
      }
      // Administrative petty theft (<= 3328 грн)
      if (simAge >= 16) {
        return {
          category: 'Адміністративне правопорушення — дрібне викрадення (ст. 51 КУпАП)',
          subject:
            simAge < 18
              ? `Особиста адміністративна відповідальність (${simAge} р., із 16 років за ст. 12 КУпАП)`
              : `Повна адміністративна відповідальність (${simAge} р.)`,
          norm: 'Ст. 51 КУпАП (до 2 НМДГ = 3 328 грн у 2026 р.), ст. 12, 24-1, 32 КУпАП.',
          detail:
            simAge < 18
              ? `Сума ${simAmount.toLocaleString('uk-UA')} грн не перевищує 3 328 грн. До 16–17-річного застосовуються заходи впливу ст. 24-1 КУпАП або штраф, проте адмінарешт заборонений (ст. 32 КУпАП).`
              : `Сума ${simAmount.toLocaleString('uk-UA')} грн у межах 3 328 грн — настає адміністративна відповідальність за ст. 51 КУпАП (штраф або громадські роботи).`,
          tone: 'warn' as const,
        };
      }
      return {
        category: 'Дрібне викрадення (ознаки ст. 51 КУпАП) — відповідальність батьків',
        subject: `Батьки або законні представники (підлітку ${simAge} р., до 16 років не є суб’єктом КУпАП)`,
        norm: 'Ст. 12, ст. 51, ч. 3 ст. 184 КУпАП; Цивільний кодекс України.',
        detail: `Оскільки сума ${simAmount.toLocaleString('uk-UA')} грн не перевищує 3 328 грн, це адміністративний проступок. До відповідальності за ч. 3 ст. 184 КУпАП притягуються батьки + цивільне відшкодування.`,
        tone: 'warn' as const,
      };
    }

    if (simScenario === 'hooliganism') {
      if (simAge < 16) {
        return {
          category: 'Дрібне хуліганство (ст. 173 КУпАП) — відповідальність батьків',
          subject: `Батьки підлітка (${simAge} р. — нижче віку адмінвідповідальності 16 р.)`,
          norm: 'Ст. 12, ст. 173, ч. 3 ст. 184 КУпАП.',
          detail:
            'Підліток до 16 років не є суб’єктом КУпАП. Адміністративний штраф за невиконання обов’язків щодо виховання накладається на батьків (ч. 3 ст. 184 КУпАП) разом із відшкодуванням матеріальної шкоди.',
          tone: 'warn' as const,
        };
      }
      if (simAge < 18) {
        return {
          category: 'Адміністративна відповідальність на загальних підставах (виняток ст. 13 КУпАП)',
          subject: `Особиста відповідальність неповнолітнього (${simAge} р.), БЕЗ адмінарешту`,
          norm: 'Ст. 12, ст. 13, ст. 173, ст. 185, ст. 32 КУпАП.',
          detail:
            'За дрібне хуліганство (ст. 173) та злісну непокору поліцейському (ст. 185) неповнолітні 16–17 років відповідають на загальних підставах (штраф, громадські роботи), але ст. 32 КУпАП суворо забороняє адміністративний арешт до 18 років.',
          tone: 'warn' as const,
        };
      }
      return {
        category: 'Повна адміністративна відповідальність (ст. 173 КУпАП)',
        subject: `Повнолітня особа (${simAge} р.)`,
        norm: 'Ст. 173 КУпАП.',
        detail: 'Суд може накласти штраф, громадські/виправні роботи або адміністративний арешт.',
        tone: 'danger' as const,
      };
    }

    if (simScenario === 'curfew') {
      return {
        category: 'Правомірна поведінка (рух до укриття під час «Повітряної тривоги»)',
        subject: 'Відповідальність НЕ настає; вимоги штрафу на місці неправомірні',
        norm: 'Ст. 55, 59, 64 Конституції України; чинне регулювання воєнного стану 2026 р.',
        detail:
          'Під час сигналу «Повітряна тривога» дозволено прямувати найкоротшим маршрутом до найближчого укриття без перепустки. Окремої статті КУпАП за комендантську годину у 2026 р. немає; право на адвоката (ст. 59 КУ) не може бути обмежене навіть під час воєнного стану (ст. 64 КУ).',
        tone: 'safe' as const,
      };
    }

    // retroactive
    return simLawChange === 'softer'
      ? {
          category: 'Застосовується НОВИЙ м’якший закон (зворотна дія в часі)',
          subject: 'Суд зобов’язаний застосувати нову, м’якшу санкцію',
          norm: 'Ст. 58 Конституції України, ст. 5 КК України.',
          detail:
            'Закони, які пом’якшують або скасовують відповідальність особи, мають зворотну дію в часі і поширюються на діяння, вчинені до набрання ними чинності.',
          tone: 'safe' as const,
        }
      : {
          category: 'Застосовується СТАРИЙ закон (незворотність суворішого закону)',
          subject: 'Новий суворіший закон НЕ має зворотної дії в часі',
          norm: 'Ст. 58 Конституції України, ст. 5 КК України.',
          detail:
            'Закон, що встановлює або посилює відповідальність, не може застосовуватися до діянь, вчинених до дня набрання ним чинності.',
          tone: 'warn' as const,
        };
  };

  const verdict = computeQualificationVerdict();
  const activePyramid = PYRAMID_LEVELS.find((p) => p.level === selectedPyramid) || PYRAMID_LEVELS[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Studio Header & Segmented Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#2B3440] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Необов’язкове повторення перед роботою · Не впливає на оцінку
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F3F4F6]">
            Інтерактивна студія теорії
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Розділи студії теорії"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#1C232D] overflow-x-auto"
        >
          {(
            [
              { id: 'lessons', label: 'Уроки (1–5)' },
              { id: 'trainers', label: 'Тренажери' },
              { id: 'glossary', label: 'Словник' },
              { id: 'cheatsheet', label: 'Шпаргалка IRAC' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={studioTab === tab.id}
              onClick={() => setStudioTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTab === tab.id
                  ? 'bg-white dark:bg-[#2B3440] text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: LESSONS */}
      {studioTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Lesson Navigation Rail */}
          <aside className="lg:col-span-4 space-y-2">
            {THEORY_LESSONS.map((lesson) => {
              const active = lesson.id === activeLesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveLessonId(lesson.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#161B22] border-[#4338CA] dark:border-[#E0A83B]'
                      : 'bg-white/70 dark:bg-[#161B22]/60 border-slate-200 dark:border-[#2B3440] hover:bg-white dark:hover:bg-[#161B22]'
                  }`}
                >
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        active ? 'text-[#4338CA] dark:text-[#E0A83B]' : 'text-slate-400 dark:text-[#6B7280]'
                      }`}
                    >
                      {lesson.number}.
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-slate-900 dark:text-[#F3F4F6]">
                        {lesson.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">{lesson.topics}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Active Lesson Content */}
          <article className="lg:col-span-8 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl overflow-hidden">
            {/* Editorial Illustration with Zero-Broken-Image fallback */}
            <div className="relative h-52 sm:h-64 bg-slate-100 dark:bg-[#1C232D] overflow-hidden">
              {!imageErrors[activeLesson.id] ? (
                <img
                  src={activeLesson.imageUrl}
                  alt={activeLesson.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImageErrors((prev) => ({ ...prev, [activeLesson.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-[#161B22] dark:to-[#1C232D]">
                  <Scale className="w-10 h-10 text-[#4338CA] dark:text-[#E0A83B] mb-2" />
                  <p className="font-display font-bold text-slate-800 dark:text-[#F3F4F6]">
                    {activeLesson.title}
                  </p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent flex items-end p-5 sm:p-6">
                <div className="text-white space-y-1">
                  <p className="text-xs font-medium text-slate-200">
                    Урок {activeLesson.number} · {activeLesson.topics}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug">
                    {activeLesson.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-base text-slate-700 dark:text-[#D1D5DB] leading-relaxed">
                {activeLesson.lead}
              </p>

              <div className="space-y-4">
                {activeLesson.keyPoints.map((kp) => (
                  <div
                    key={kp.title}
                    className="pt-4 border-t border-slate-100 dark:border-[#2B3440]/80 space-y-1.5"
                  >
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
                      {kp.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                      {kp.detail}
                    </p>
                  </div>
                ))}
              </div>

              {/* Clean hairline callout (No thick border-l-4!) */}
              <div className="p-4 rounded-xl bg-[#EEF2FF]/70 dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440] space-y-1">
                <p className="text-sm font-bold text-[#4338CA] dark:text-[#E0A83B]">
                  {activeLesson.callout.title}
                </p>
                <p className="text-sm text-slate-700 dark:text-[#D1D5DB]">
                  {activeLesson.callout.body}
                </p>
              </div>

              {/* Instant Self-Check */}
              {activeLesson.selfChecks.map((quiz) => {
                const chosen = quizAnswers[quiz.id];
                const isAnswered = chosen !== undefined;
                const isCorrect = chosen === quiz.correctIndex;
                return (
                  <div
                    key={quiz.id}
                    className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9CA3AF]">
                      <span className="font-semibold">Миттєва самоперевірка (неоцінювана)</span>
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
                      {quiz.question}
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {quiz.options.map((opt, idx) => {
                        const selected = chosen === idx;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [quiz.id]: idx }))
                            }
                            className={`text-left px-3.5 py-2.5 text-sm rounded-lg border transition-colors cursor-pointer ${
                              selected
                                ? idx === quiz.correctIndex
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                                  : 'bg-red-50 dark:bg-red-950/40 border-red-400 text-red-900 dark:text-red-200 font-semibold'
                                : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-[#2B3440] text-slate-800 dark:text-[#D1D5DB] hover:border-[#4338CA] dark:hover:border-[#E0A83B]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <div
                        className={`p-3 rounded-lg text-sm flex items-start gap-2.5 ${
                          isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        )}
                        <span>
                          <strong>{isCorrect ? 'Правильно! ' : 'Зверніть увагу: '}</strong>
                          {quiz.explanation}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: TWO INTERACTIVE LAW TRAINERS */}
      {studioTab === 'trainers' && (
        <div className="space-y-8">
          {/* Trainer 1: 2026 Legal Qualification Simulator */}
          <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B]">
                <Scale className="w-4 h-4" />
                <span>Тренажер 1 · Актуальні норми України 2026 року</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
                Симулятор правової кваліфікації (вік, сума викрадення, воєнний стан, дія закону)
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
                Змінюйте параметри ситуації, щоб перевірити межу між адміністративною та кримінальною відповідальністю (поріг 2 НМДГ = 3 328 грн у 2026 р.).
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Controls */}
              <div className="lg:col-span-5 space-y-5 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440]">
                <div>
                  <label
                    htmlFor="sim-scenario"
                    className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6] mb-1.5"
                  >
                    Тип правової ситуації
                  </label>
                  <select
                    id="sim-scenario"
                    value={simScenario}
                    onChange={(e) => setSimScenario(e.target.value as ScenarioType)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#161B22] text-slate-900 dark:text-[#F3F4F6]"
                  >
                    <option value="theft">Таємне викрадення майна (ст. 51 КУпАП / ст. 185 КК)</option>
                    <option value="hooliganism">Дрібне хуліганство / непокора поліції (ст. 173, 185 КУпАП)</option>
                    <option value="curfew">Рух до укриття в комендантську годину під час тривоги</option>
                    <option value="retroactive">Зміна санкції новим законом до вироку (ст. 58 КУ)</option>
                  </select>
                </div>

                {(simScenario === 'theft' || simScenario === 'hooliganism') && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="sim-age" className="font-semibold text-slate-800 dark:text-[#F3F4F6]">
                        Вік особи
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#4338CA] dark:text-[#E0A83B]">
                        {simAge} років
                      </span>
                    </div>
                    <input
                      id="sim-age"
                      type="range"
                      min={12}
                      max={19}
                      step={1}
                      value={simAge}
                      onChange={(e) => setSimAge(Number(e.target.value))}
                      className="w-full accent-[#4338CA] dark:accent-[#E0A83B]"
                    />
                    <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500">
                      <span>12</span>
                      <span>14 (КК ч.2)</span>
                      <span>16 (КУпАП)</span>
                      <span>18 (Повнол.)</span>
                      <span>19</span>
                    </div>
                  </div>
                )}

                {simScenario === 'theft' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="sim-amount" className="font-semibold text-slate-800 dark:text-[#F3F4F6]">
                        Вартість викраденого майна
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#4338CA] dark:text-[#E0A83B]">
                        {simAmount.toLocaleString('uk-UA')} грн
                      </span>
                    </div>
                    <input
                      id="sim-amount"
                      type="range"
                      min={500}
                      max={8000}
                      step={100}
                      value={simAmount}
                      onChange={(e) => setSimAmount(Number(e.target.value))}
                      className="w-full accent-[#4338CA] dark:accent-[#E0A83B]"
                    />
                    <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500">
                      <span>500 грн</span>
                      <span>Поріг: 3 328 грн</span>
                      <span>8 000 грн</span>
                    </div>
                  </div>
                )}

                {simScenario === 'retroactive' && (
                  <div className="space-y-2">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6]">
                      Характер нового закону, що набрав чинності до вироку
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSimLawChange('softer')}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer ${
                          simLawChange === 'softer'
                            ? 'bg-[#4338CA] text-white border-[#4338CA] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:border-[#E0A83B]'
                            : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#D1D5DB]'
                        }`}
                      >
                        Пом’якшує покарання
                      </button>
                      <button
                        type="button"
                        onClick={() => setSimLawChange('harsher')}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer ${
                          simLawChange === 'harsher'
                            ? 'bg-[#4338CA] text-white border-[#4338CA] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:border-[#E0A83B]'
                            : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-[#2B3440] text-slate-700 dark:text-[#D1D5DB]'
                        }`}
                      >
                        Посилює покарання
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Verdict Display */}
              <div
                data-testid="simulator-verdict"
                className="lg:col-span-7 p-5 rounded-xl border border-slate-200 dark:border-[#2B3440] bg-white dark:bg-[#1C232D] space-y-4"
              >
                <div className="space-y-1">
                  <p
                    className={`text-xs font-bold uppercase tracking-wide ${
                      verdict.tone === 'danger'
                        ? 'text-red-600 dark:text-red-400'
                        : verdict.tone === 'warn'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    Правовий висновок симулятора
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
                    {verdict.category}
                  </h3>
                </div>

                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Суб’єкт відповідальності:</dt>
                    <dd className="text-slate-900 dark:text-[#F3F4F6] font-medium mt-0.5">{verdict.subject}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Нормативна база (2026):</dt>
                    <dd className="text-slate-800 dark:text-[#D1D5DB] mt-0.5">{verdict.norm}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Пояснення для алгоритму IRAC:</dt>
                    <dd className="text-slate-700 dark:text-[#D1D5DB] mt-0.5 leading-relaxed">{verdict.detail}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* Trainer 2: Interactive Legal Pyramid */}
          <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B]">
                <Sparkles className="w-4 h-4" />
                <span>Тренажер 2 · Тема 3</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
                Інтерактивна піраміда нормативно-правових актів України
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
                Натисніть на будь-який рівень ієрархії, щоб перевірити орган ухвалення, юридичну силу та приклади.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 flex flex-col items-center gap-2.5">
                {PYRAMID_LEVELS.map((tier, idx) => {
                  const widths = ['w-[58%]', 'w-[72%]', 'w-[86%]', 'w-full'];
                  const selected = tier.level === selectedPyramid;
                  return (
                    <button
                      key={tier.level}
                      type="button"
                      onClick={() => setSelectedPyramid(tier.level)}
                      className={`${widths[idx]} py-3 px-4 rounded-lg border text-center transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#4338CA] text-white border-[#4338CA] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:border-[#E0A83B] font-bold'
                          : 'bg-[#F8FAFC] dark:bg-[#0E1116] text-slate-800 dark:text-[#F3F4F6] border-slate-200 dark:border-[#2B3440] hover:border-[#4338CA] dark:hover:border-[#E0A83B] font-semibold'
                      }`}
                    >
                      <span className="font-mono text-xs mr-2 opacity-80">{tier.level}.</span>
                      <span className="text-xs sm:text-sm">{tier.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-6 p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-3 text-sm">
                <p className="font-mono text-xs font-semibold text-[#4338CA] dark:text-[#E0A83B]">
                  Рівень ієрархії {activePyramid.level} з 4
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
                  {activePyramid.name}
                </h3>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Хто ухвалює: </span>
                  <span className="text-slate-900 dark:text-[#F3F4F6]">{activePyramid.issuer}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Юридична сила: </span>
                  <span className="text-slate-900 dark:text-[#F3F4F6]">{activePyramid.force}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-[#9CA3AF]">Приклади: </span>
                  <span className="text-slate-700 dark:text-[#D1D5DB]">{activePyramid.examples}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: SEARCHABLE GLOSSARY */}
      {studioTab === 'glossary' && (
        <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
                Словник термінів Розділу 1
              </h2>
              <p className="text-sm text-slate-500 dark:text-[#9CA3AF]">
                Показано {filteredGlossary.length} із {LEGAL_GLOSSARY.length} ключових понять
              </p>
            </div>
            <div className="relative sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Пошук терміна або статті..."
                aria-label="Пошук у словнику термінів"
                className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116] text-slate-900 dark:text-[#F3F4F6]"
              />
            </div>
          </div>

          {filteredGlossary.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-[#9CA3AF] py-6 text-center">
              За запитом «{glossaryQuery}» нічого не знайдено.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGlossary.map((entry) => (
                <div
                  key={entry.term}
                  className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-1"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
                      {entry.term}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-[#9CA3AF] shrink-0">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
                    {entry.definition}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: ONE-PAGE CHEAT SHEET & IRAC GUIDE */}
      {studioTab === 'cheatsheet' && (
        <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F3F4F6]">
              Односторінкова шпаргалка-конспект та пам’ятка IRAC
            </h2>
            <p className="text-sm text-slate-500 dark:text-[#9CA3AF]">
              Стислий орієнтир перед початком семестрової діагностичної роботи.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2.5">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
                Ключові цифри й норми на 2026 рік
              </h3>
              <ul className="space-y-2 text-slate-700 dark:text-[#D1D5DB] list-disc pl-5">
                <li><strong>Поріг дрібного викрадення (ст. 51 КУпАП):</strong> до 2 НМДГ = <span className="font-mono font-semibold">3 328 грн</span>. Понад цю суму — кримінальна відповідальність (ст. 185 КК).</li>
                <li><strong>Вік відповідальності:</strong> КУпАП — з <span className="font-mono">16</span> років (за 14–16 р. відповідають батьки за ч. 3 ст. 184); КК — загальний з <span className="font-mono">16</span> р., знижений з <span className="font-mono">14</span> р. (крадіжка, грабіж, розбій, вбивство, хуліганство — ч. 2 ст. 22). Відлік — з <strong>наступної доби</strong> після дня народження.</li>
                <li><strong>Заборонені покарання для неповнолітніх:</strong> адміністративний арешт (ст. 32 КУпАП) та довічне позбавлення волі (КК). Замість арешту в КК — <strong>пробаційний нагляд</strong> (1–2 роки, ст. 98, 101 КК).</li>
                <li><strong>Воєнний стан (ст. 64 КУ):</strong> абсолютними є право на життя, гідність (ст. 28), судовий захист (ст. 55), адвоката (ст. 59), презумпція невинуватості (ст. 62). Під час повітряної тривоги рух до укриття дозволений без перепустки.</li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
                Формула ідеального кейсу IRAC (10 балів)
              </h3>
              <ol className="space-y-2 text-slate-700 dark:text-[#D1D5DB]">
                <li><strong className="font-mono text-[#4338CA] dark:text-[#E0A83B]">I — Issue (0–2 б.):</strong> Чітко сформулюйте всі правові питання кейсу.</li>
                <li><strong className="font-mono text-[#4338CA] dark:text-[#E0A83B]">R — Rule (0–2 б.):</strong> Наведіть зміст релевантних норм і джерело (Конституція України, КК, КУпАП).</li>
                <li><strong className="font-mono text-[#4338CA] dark:text-[#E0A83B]">A — Analysis (0–3 б.):</strong> Зіставте конкретні факти (вік, сума, дата, дії кожного учасника) із законом.</li>
                <li><strong className="font-mono text-[#4338CA] dark:text-[#E0A83B]">C — Conclusion (0–3 б.):</strong> Сформулюйте підсумковий вердикт і практичний алгоритм правомірної поведінки чи захисту прав.</li>
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* Footer CTA inside Theory Studio */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-[#2B3440]">
        <button
          type="button"
          onClick={onBackToStart}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>Повернутися до профілю</span>
        </button>

        {canStartExam && (
          <button
            type="button"
            onClick={onStartExam}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] transition-colors cursor-pointer"
          >
            <span>Готовий(-а) — перейти до діагностичної роботи</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
