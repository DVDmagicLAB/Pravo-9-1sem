/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Панель учителя (RBAC: dvdaydenko@gmail.com):
 * - Журнал робіт у Firestore + пакетний імпорт JSON-копій із перевіркою контрольної суми
 * - Робоче місце оцінювання з рубриками IRAC (10 б.) та Есе (8 б.) і протоколом A4
 * - Довідник ключів та еталонних моделей усіх 5 варіантів
 * - Гайд розгортання та швидкий перехід до автономного архівного режиму (?mode=archive)
 */

import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  BookMarked,
  FileUp,
  Globe,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import { SCALE_48_TO_12, VARIANTS_DATA, VARIANT_IDS } from '../data/variantsData';
import {
  deleteSubmissionAttempt,
  describeFirestoreError,
  importBackupSubmission,
  isTeacherAdmin,
  listAllSubmissions,
  saveTeacherGrade,
} from '../firebase';
import type { SubmissionRecord, TeacherRubricScores, VariantId } from '../types/diagnostic';
import { parseBackupJson } from '../utils/scoring';
import { GradingProtocolWorkspace } from './GradingProtocolWorkspace';

interface TeacherPanelProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onOpenArchiveMode: () => void;
}

type TeacherSubTab = 'journal' | 'keys' | 'guide';

export function TeacherPanel({
  user,
  authLoading,
  onSignIn,
  onOpenArchiveMode,
}: TeacherPanelProps) {
  const isAdmin = isTeacherAdmin(user);
  const [subTab, setSubTab] = useState<TeacherSubTab>('journal');
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [savingGrade, setSavingGrade] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [importLog, setImportLog] = useState<string[]>([]);
  const [keysVariant, setKeysVariant] = useState<VariantId>(1);

  const fetchJournal = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingList(true);
    setListError(null);
    try {
      const items = await listAllSubmissions();
      setSubmissions(items);
    } catch (err) {
      setListError(describeFirestoreError(err));
    } finally {
      setLoadingList(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void fetchJournal();
    }
  }, [isAdmin, fetchJournal]);

  const handleBatchImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const logs: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const parsed = parseBackupJson(json);
        const result = await importBackupSubmission(parsed.submission);
        if (result === 'duplicate') {
          logs.push(`Пропущено дублікат: ${file.name} (${parsed.submission.fullName} — запис уже є в журналі).`);
        } else {
          logs.push(
            `Імпортовано: ${file.name} (${parsed.submission.fullName}, В${parsed.submission.variantId}, автобалів: ${parsed.submission.autoSummary.totalAuto}/30).${
              parsed.checksumWarning ? ` Увага: ${parsed.checksumWarning}` : ''
            }`
          );
        }
      } catch (err) {
        logs.push(
          `Помилка імпорту ${file.name}: ${
            err instanceof Error ? err.message : 'некоректний файл'
          }`
        );
      }
    }

    setImportLog(logs);
    e.target.value = '';
    await fetchJournal();
  };

  // Unauthenticated or non-admin gate
  if (!user || !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-[#4338CA] dark:text-[#E0A83B] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F3F4F6]">
                Вхід до Панелі вчителя
              </h1>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
                Доступ до хмарного журналу робіт, ключів та оцінювання відкритий лише для підтвердженого облікового запису вчителя ({LICENSE_INFO.authorShortName}).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Увійти через Google як учитель</span>
            </button>

            <button
              type="button"
              onClick={onOpenArchiveMode}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              <span>Автономна офлайн-комісія (PIN)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedSubmission = submissions.find((s) => s.uid === selectedUid) || null;

  const filteredSubmissions = submissions.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      (s.studyForm || '').toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      `варіант ${s.variantId}`.includes(q)
    );
  });

  if (selectedSubmission) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <GradingProtocolWorkspace
          submission={selectedSubmission}
          onBack={() => {
            setSelectedUid(null);
            setSaveMessage(null);
          }}
          saving={savingGrade}
          saveStatusMsg={saveMessage}
          onSaveGrade={async (rubric: TeacherRubricScores, comment: string) => {
            setSavingGrade(true);
            setSaveMessage(null);
            try {
              const updated = await saveTeacherGrade(selectedSubmission, rubric, comment);
              setSubmissions((prev) =>
                prev.map((item) => (item.uid === updated.uid ? updated : item))
              );
              setSaveMessage(
                `Оцінку збережено в Firestore: ${updated.finalGrade}/12 (${updated.finalLevel}, ${updated.finalRaw}/48 б.).`
              );
            } catch (err) {
              setSaveMessage(describeFirestoreError(err));
            } finally {
              setSavingGrade(false);
            }
          }}
          onResetAttempt={async () => {
            await deleteSubmissionAttempt(selectedSubmission.uid);
            setSubmissions((prev) => prev.filter((item) => item.uid !== selectedSubmission.uid));
            setSelectedUid(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#2B3440] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
            Адміністратор: {user.email} · {LICENSE_INFO.academicYear}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F3F4F6]">
            Панель учителя правознавства
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#1C232D]"
          >
            {(
              [
                { id: 'journal', label: `Журнал (${submissions.length})` },
                { id: 'keys', label: 'Ключі 5 варіантів' },
                { id: 'guide', label: 'Методика і розгортання' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={subTab === tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  subTab === tab.id
                    ? 'bg-white dark:bg-[#2B3440] text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenArchiveMode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
          >
            <Archive className="w-4 h-4" />
            <span>Архівний режим</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: JOURNAL & BATCH JSON IMPORT */}
      {subTab === 'journal' && (
        <section className="space-y-4">
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук за ПІБ, класом, формою або варіантом..."
                aria-label="Пошук у журналі робіт"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] cursor-pointer">
                <FileUp className="w-4 h-4" />
                <span>Імпортувати JSON-копії</span>
                <input
                  type="file"
                  accept=".json"
                  multiple
                  onChange={handleBatchImport}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                disabled={loadingList}
                onClick={() => void fetchJournal()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
                <span>Оновити</span>
              </button>
            </div>
          </div>

          {importLog.length > 0 && (
            <div className="p-4 rounded-xl bg-[#EEF2FF]/70 dark:bg-[#1C232D] border border-indigo-200/70 dark:border-[#2B3440] text-sm space-y-1">
              <p className="font-bold text-slate-900 dark:text-[#F3F4F6]">Звіт пакетного імпорту:</p>
              {importLog.map((line) => (
                <p key={line} className="text-xs sm:text-sm text-slate-700 dark:text-[#D1D5DB]">
                  • {line}
                </p>
              ))}
            </div>
          )}

          {listError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {listError}
            </p>
          )}

          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl overflow-hidden">
            {filteredSubmissions.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-base font-semibold text-slate-800 dark:text-[#F3F4F6]">
                  {loadingList ? 'Завантаження журналу...' : 'Поки що немає зданих робіт'}
                </p>
                <p className="text-sm text-slate-500 dark:text-[#9CA3AF]">
                  Щойно учні здадуть роботи або ви імпортуєте резервні файли .json, вони з’являться у цьому журналі.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-[#0E1116] text-left text-xs text-slate-500 dark:text-[#9CA3AF] border-b border-slate-200 dark:border-[#2B3440]">
                      <th className="py-3 px-4">Учень</th>
                      <th className="py-3 px-3">Варіант</th>
                      <th className="py-3 px-3">Авто (30)</th>
                      <th className="py-3 px-3">Разом (48)</th>
                      <th className="py-3 px-3">Оцінка</th>
                      <th className="py-3 px-3">Самостійність</th>
                      <th className="py-3 px-4 text-right">Дія</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#2B3440]">
                    {filteredSubmissions.map((s) => (
                      <tr key={s.uid} className="hover:bg-slate-50/70 dark:hover:bg-[#1C232D]/50">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-[#F3F4F6]">
                            {s.fullName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                            {s.className}
                            {s.studyForm ? ` · ${s.studyForm}` : ''} ·{' '}
                            {new Date(s.submittedAt).toLocaleDateString('uk-UA')}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums">В{s.variantId}</td>
                        <td className="py-3 px-3 font-mono tabular-nums font-semibold">
                          {s.autoSummary.totalAuto}/30
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums font-semibold">
                          {s.finalRaw}/48
                        </td>
                        <td className="py-3 px-3">
                          {s.status === 'graded' ? (
                            <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                              {s.finalGrade}/12 ({s.finalLevel})
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                              Очікує перевірки
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs font-mono tabular-nums text-slate-600 dark:text-[#9CA3AF]">
                          Вкл: {s.integrity.tabSwitches} ({s.integrity.awaySeconds}с) · Вст:{' '}
                          {s.integrity.pasteAttempts}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedUid(s.uid)}
                            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] cursor-pointer"
                          >
                            {s.status === 'graded' ? 'Протокол' : 'Перевірити'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SUB-TAB 2: REFERENCE KEYS FOR ALL 5 VARIANTS */}
      {subTab === 'keys' && (
        <section className="space-y-6">
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
              Зведена матриця ключів до закритих завдань (Блоки I–III, Варіанти 1–5)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm border-collapse border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0E1116] text-left">
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">№</th>
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">ГР</th>
                    {VARIANT_IDS.map((vid) => (
                      <th key={vid} className="p-2 border border-slate-200 dark:border-[#2B3440]">
                        В{vid}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {VARIANTS_DATA[1].mcq.map((q1, idx) => (
                    <tr key={q1.n}>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.n}</td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.gr}</td>
                      {VARIANT_IDS.map((vid) => (
                        <td key={vid} className="p-2 border border-slate-200 dark:border-[#2B3440] font-bold">
                          {VARIANTS_DATA[vid].mcq[idx].ans}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {VARIANTS_DATA[1].tf.map((q1, idx) => (
                    <tr key={q1.n}>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.n}</td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.gr}</td>
                      {VARIANT_IDS.map((vid) => (
                        <td key={vid} className="p-2 border border-slate-200 dark:border-[#2B3440] font-bold">
                          {VARIANTS_DATA[vid].tf[idx].ans}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {VARIANTS_DATA[1].matching.map((q1, idx) => (
                    <tr key={q1.n}>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.n}</td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{q1.gr}</td>
                      {VARIANT_IDS.map((vid) => {
                        const ans = VARIANTS_DATA[vid].matching[idx].ans;
                        return (
                          <td key={vid} className="p-2 border border-slate-200 dark:border-[#2B3440]">
                            1-{ans[1]}, 2-{ans[2]}, 3-{ans[3]}, 4-{ans[4]}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Model Answers for IRAC & Open per Variant */}
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F3F4F6]">
                Еталонні моделі Блоку IV (IRAC) та Блоку V
              </h2>
              <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0E1116]">
                {VARIANT_IDS.map((vid) => (
                  <button
                    key={vid}
                    type="button"
                    onClick={() => setKeysVariant(vid)}
                    className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer ${
                      keysVariant === vid
                        ? 'bg-[#4338CA] text-white dark:bg-[#E0A83B] dark:text-[#0E1116]'
                        : 'text-slate-600 dark:text-[#9CA3AF]'
                    }`}
                  >
                    В{vid}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-2">
                <p className="font-bold text-[#4338CA] dark:text-[#E0A83B]">
                  Завдання № 22 — IRAC (Варіант {keysVariant}, 10 балів)
                </p>
                <p><strong>I (Issue):</strong> {VARIANTS_DATA[keysVariant].irac.model.issue}</p>
                <p><strong>R (Rule):</strong> {VARIANTS_DATA[keysVariant].irac.model.rule}</p>
                <p><strong>A (Analysis):</strong> {VARIANTS_DATA[keysVariant].irac.model.analysis}</p>
                <p><strong>C (Conclusion):</strong> {VARIANTS_DATA[keysVariant].irac.model.conclusion}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1116] border border-slate-200 dark:border-[#2B3440] space-y-2">
                <p className="font-bold text-[#4338CA] dark:text-[#E0A83B]">
                  Завдання № 23 — Відкрите питання (Варіант {keysVariant}, 8 балів)
                </p>
                <p>{VARIANTS_DATA[keysVariant].open.model}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SUB-TAB 3: METHODOLOGY, SCALE & GITHUB PAGES DEPLOYMENT */}
      {subTab === 'guide' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#4338CA] dark:text-[#E0A83B]">
              <BookMarked className="w-4 h-4" />
              <span>Шкала переведення 48 → 12 балів ({LICENSE_INFO.normativeRef})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm border-collapse border border-slate-200 dark:border-[#2B3440]">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#0E1116] text-left">
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Оцінка</th>
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Рівень</th>
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Бали (із 48)</th>
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Частка</th>
                    <th className="p-2 border border-slate-200 dark:border-[#2B3440]">Характеристика</th>
                  </tr>
                </thead>
                <tbody>
                  {SCALE_48_TO_12.map((row) => (
                    <tr key={row.grade}>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums font-bold">
                        {row.grade}
                      </td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{row.level}</td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums">
                        {row.min === row.max ? row.min : `${row.min}–${row.max}`}
                      </td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440] font-mono tabular-nums">
                        {row.pct}
                      </td>
                      <td className="p-2 border border-slate-200 dark:border-[#2B3440]">{row.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4338CA] dark:text-[#E0A83B]">
                <Globe className="w-4 h-4" />
                <span>Розгортання на GitHub Pages (власний домен CNAME)</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
                Застосунок працює повністю на стороні браузера (SPA + Firebase SDK), тому на GitHub Pages зберігається 100% функціоналу: вхід Google, журнал робіт у Firestore, Студія теорії, друк протоколу А4, JSON-резерв і архівний режим (<span className="font-mono">?mode=archive</span>).
              </p>
            </div>

            <ol className="space-y-3 text-sm text-slate-700 dark:text-[#D1D5DB]">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#4338CA] dark:text-[#E0A83B] mt-0.5 shrink-0">01.</span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Додайте файл <span className="font-mono">public/CNAME</span></strong> — впишіть одним рядком ваш піддомен без <span className="font-mono">https://</span> (наприклад, <span className="font-mono">pravo9.yourdomain.ua</span>). Сценарій <span className="font-mono">.github/workflows/deploy-pages.yml</span> автоматично скопіює його у збірку.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#4338CA] dark:text-[#E0A83B] mt-0.5 shrink-0">02.</span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Налаштуйте DNS-запис</strong> — у панелі реєстратора домену створіть запис типу <span className="font-mono">CNAME</span> для піддомену (<span className="font-mono">pravo9</span>) зі значенням <span className="font-mono">&lt;ваш-логін&gt;.github.io</span>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#4338CA] dark:text-[#E0A83B] mt-0.5 shrink-0">03.</span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Увімкніть GitHub Pages</strong> — у репозиторії відкрийте <em>Settings → Pages → Source: GitHub Actions</em>, вкажіть свій <em>Custom domain</em> і після перевірки DNS активуйте <em>Enforce HTTPS</em>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#4338CA] dark:text-[#E0A83B] mt-0.5 shrink-0">04.</span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Додайте домен у Firebase Auth</strong> — у Firebase Console (<span className="font-mono">pravo-9-1sem</span> → <em>Authentication → Settings → Authorized domains</em>) додайте ваш домен і <span className="font-mono">&lt;ваш-логін&gt;.github.io</span>, щоб працював вхід Google.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[#4338CA] dark:text-[#E0A83B] mt-0.5 shrink-0">05.</span>
                <span>
                  <strong className="text-slate-900 dark:text-[#F3F4F6]">Перевірте правила Firestore</strong> — переконайтеся, що для бази <span className="font-mono">ai-studio-afc5742d-e969-4f20-97c2-ee2ca634de6a</span> опубліковано актуальний вміст <span className="font-mono">firestore.rules</span>. Повний довідник збережено у файлі <span className="font-mono">GITHUB_PAGES_DEPLOY.md</span>.
                </span>
              </li>
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
