/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Автономний архівний режим (?mode=archive):
 * - Офлайн-комісія за PIN-кодом (2026) без потреби в сервері чи Google-авторизації
 * - Завантаження JSON-файлів учнів або останньої локальної спроби для перевірки та друку A4
 * - Експорт однофайлового автономного HTML (pravo9_diagnostic_offline.html)
 */

import { useState } from 'react';
import { Download, FileUp, FolderOpen, KeyRound, Lock } from 'lucide-react';
import { LICENSE_INFO } from '../data/licenseInfo';
import type { SubmissionRecord } from '../types/diagnostic';
import { parseBackupJson } from '../utils/scoring';
import { buildStandaloneHtmlDocument } from '../utils/standaloneHtmlExport';
import { GradingProtocolWorkspace } from './GradingProtocolWorkspace';

interface ArchiveModeProps {
  lastLocalSubmission: SubmissionRecord | null;
}

export function ArchiveMode({ lastLocalSubmission }: ArchiveModeProps) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [loadedSub, setLoadedSub] = useState<SubmissionRecord | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === LICENSE_INFO.archivePin) {
      setUnlocked(true);
      setPinError(null);
    } else {
      setPinError('Невірний PIN-код. За замовчуванням: 2026.');
    }
  };

  const handleUploadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const text = await file.text();
      const parsed = parseBackupJson(JSON.parse(text));
      setLoadedSub(parsed.submission);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Не вдалося прочитати файл результатів (.json).'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadStandaloneHtml = () => {
    const html = buildStandaloneHtmlDocument();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pravo9_diagnostic_offline.html';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (!unlocked) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <form
          onSubmit={handleUnlock}
          className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-start gap-3">
            <Lock className="w-6 h-6 text-[#4338CA] dark:text-[#E0A83B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F3F4F6]">
                Архівна офлайн-комісія
              </h1>
              <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
                Автономна перевірка JSON-робіт, формування протоколу A4 та генерація однофайлової HTML-версії без хмарної бази.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="archive-pin"
              className="block text-sm font-semibold text-slate-800 dark:text-[#F3F4F6]"
            >
              PIN-код учителя (за замовчуванням: 2026)
            </label>
            <input
              id="archive-pin"
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Введіть PIN-код"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2B3440] bg-white dark:bg-[#0E1116]"
            />
            {pinError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {pinError}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] dark:hover:bg-[#F0B94E] cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Увійти до офлайн-комісії</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="no-print bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B3440] rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F3F4F6]">
            Офлайн-комісія та автономний експорт
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9CA3AF]">
            Завантажте файл результатів учня (.json) для перевірки за рубриками IRAC і друку протоколу A4 або завантажте однофайловий HTML-додаток.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg bg-[#4338CA] text-white hover:bg-[#3730A3] dark:bg-[#E0A83B] dark:text-[#0E1116] cursor-pointer">
            <FileUp className="w-4 h-4" />
            <span>Відкрити файл результатів (.json)</span>
            <input type="file" accept=".json" onChange={handleUploadJson} className="sr-only" />
          </label>

          {lastLocalSubmission && (
            <button
              type="button"
              onClick={() => setLoadedSub(lastLocalSubmission)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Відкрити останню спробу з цього браузера</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-[#2B3440] text-slate-800 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1C232D] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Завантажити однофайловий HTML</span>
          </button>
        </div>

        {uploadError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {uploadError}
          </p>
        )}
      </section>

      {loadedSub && (
        <GradingProtocolWorkspace
          submission={loadedSub}
          onBack={() => setLoadedSub(null)}
        />
      )}
    </div>
  );
}
