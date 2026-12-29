import React, { useCallback, useEffect, useState } from 'react';
import {
  Globe,
  CheckCircle2,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Cpu,
  Languages,
  Send,
} from 'lucide-react';
import {
  translationApi,
  type AdminTranslationStatus,
  type TranslationFailureEntry,
} from '../../../i18n/api';
import { useTranslatedList, useTranslation, type LanguageCode } from '../../../i18n';
import { ApiClientError } from '../../../shared/types/api';
import { Button, ErrorBanner, Loader } from '../../../shared/components';

export const AdminLanguagesPage: React.FC = () => {
  const { t, refreshLanguagesConfig, clearLocalDynamicCache } = useTranslation();
  const tr = useTranslatedList(['Pair', 'Sample Text', 'Reason', 'Time']);

  const [status, setStatus] = useState<AdminTranslationStatus | null>(null);
  const [failures, setFailures] = useState<TranslationFailureEntry[]>([]);
  const [defaultLang, setDefaultLang] = useState<LanguageCode>('en');
  const [enabledLangs, setEnabledLangs] = useState<LanguageCode[]>(['en', 'hi', 'te', 'ml', 'ta', 'kn']);

  const [testInput, setTestInput] = useState('Fresh farm turmeric powder — 100% pure from DorReach (₹270).');
  const [testTarget, setTestTarget] = useState<LanguageCode>('te');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testMeta, setTestMeta] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [st, failList] = await Promise.all([
        translationApi.getAdminStatus(),
        translationApi.getFailures(30),
      ]);
      setStatus(st);
      setFailures(failList);
      setDefaultLang(st.default_language);
      setEnabledLangs(st.enabled_languages);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleLanguage = (code: LanguageCode) => {
    setError(null);
    setEnabledLangs((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 1) {
          setError(t('admin.languages.atLeastOneError'));
          return prev;
        }
        const next = prev.filter((c) => c !== code);
        if (defaultLang === code) {
          setDefaultLang(next[0]);
        }
        return next;
      }
      return [...prev, code];
    });
  };

  const handleSave = async () => {
    if (enabledLangs.length === 0) {
      setError(t('admin.languages.atLeastOneError'));
      return;
    }
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const nextEnabled = enabledLangs.includes(defaultLang)
        ? enabledLangs
        : [...enabledLangs, defaultLang];
      const updated = await translationApi.updateAdminSettings({
        default_language: defaultLang,
        enabled_languages: nextEnabled,
      });
      setStatus(updated);
      setDefaultLang(updated.default_language);
      setEnabledLangs(updated.enabled_languages);
      await refreshLanguagesConfig();
      setSuccess(t('admin.languages.settingsSaved'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearCache = async (targetLang?: LanguageCode) => {
    setIsClearing(true);
    setError(null);
    setSuccess(null);
    try {
      const cleared = await translationApi.clearCache(targetLang);
      clearLocalDynamicCache();
      setSuccess(
        t('admin.languages.cacheCleared', {
          db: cleared.db_deleted,
          mem: cleared.memory_deleted,
        })
      );
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsClearing(false);
    }
  };

  const handleTestTranslate = async () => {
    if (!testInput.trim()) return;
    setIsTesting(true);
    setError(null);
    setTestResult(null);
    setTestMeta(null);
    try {
      const res = await translationApi.translateText(testInput.trim(), testTarget, 'en');
      setTestResult(res.translated_text);
      setTestMeta(
        `${res.cached ? 'Cached' : 'Fresh neural translation'} • ${res.engine}${
          res.fallback ? ' (fallback)' : ''
        }`
      );
      const updated = await translationApi.getAdminStatus();
      setStatus(updated);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.somethingWentWrong'));
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading && !status) return <Loader label={t('common.loading')} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#123F27] flex items-center gap-2.5">
            <Languages className="w-6 h-6 text-[#4D8B38]" />
            <span>{t('admin.languages.title')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#687269] mt-1">
            {t('admin.languages.subtitle')}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => void loadData()}
        >
          {t('common.retry')}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && (
        <div className="p-3 rounded-2xl bg-[#EAF3DF] text-[#123F27] text-xs sm:text-sm flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#4D8B38] shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Role notice */}
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
        {t('admin.languages.roleNotice')}
      </div>

      {/* Engine Status Cards */}
      {status && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#123F27]/12 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#687269]">
              <Cpu className="w-3.5 h-3.5 text-[#4D8B38]" />
              <span>{t('admin.languages.modelFiles')}</span>
            </div>
            <div
              className={`text-base font-bold ${
                status.model_present ? 'text-[#4D8B38]' : 'text-rose-700'
              }`}
            >
              {status.model_present ? t('admin.languages.ready') : t('admin.languages.missing')}
            </div>
            <div className="text-[11px] text-[#687269]">
              {status.model_loaded ? t('admin.languages.loaded') : t('admin.languages.standby')}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#123F27]/12 p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#687269]">
              {t('admin.languages.dbCache')}
            </div>
            <div className="text-2xl font-bold text-[#123F27]">{status.cache_entries}</div>
            <div className="text-[11px] text-[#687269]">
              {t('admin.languages.memCache')}: {status.memory_cache_entries}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#123F27]/12 p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#687269]">
              {t('admin.languages.enabledLanguages')}
            </div>
            <div className="text-2xl font-bold text-[#123F27]">
              {status.enabled_languages.length} / {status.languages.length}
            </div>
            <div className="text-[11px] text-[#687269] truncate">{status.engine}</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#123F27]/12 p-4 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#687269]">
              {t('admin.languages.failures')}
            </div>
            <div
              className={`text-2xl font-bold ${
                status.failure_count > 0 ? 'text-rose-700' : 'text-[#123F27]'
              }`}
            >
              {status.failure_count}
            </div>
            <div className="text-[11px] text-[#687269]">
              {t('admin.languages.defaultLanguage')}: {status.default_language.toUpperCase()}
            </div>
          </div>
        </div>
      )}

      {/* Argos Evaluation Note */}
      {status && (
        <div className="bg-[#EAF3DF]/60 border border-[#4D8B38]/25 rounded-2xl p-4 text-xs text-[#123F27] space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-[#4D8B38]" />
            <span>{t('admin.languages.argosNoteTitle')}</span>
          </div>
          <p className="text-[#202820] leading-relaxed">{t('admin.languages.argosNote')}</p>
        </div>
      )}

      {/* Global Language Configuration */}
      {status && (
        <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
              {t('admin.languages.globalConfig')}
            </h2>
            <Button
              variant="outline"
              size="sm"
              isLoading={isClearing}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => void handleClearCache()}
            >
              {t('admin.languages.clearAllCache')}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {status.languages.map((lang) => {
              const isEnabled = enabledLangs.includes(lang.code);
              const isDefault = defaultLang === lang.code;
              return (
                <div
                  key={lang.code}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    isEnabled
                      ? 'bg-[#FAF8EF] border-[#4D8B38]/35'
                      : 'bg-white border-[#123F27]/10 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-bold text-[#123F27]">{lang.native_name}</div>
                      <div className="text-xs text-[#687269]">
                        {lang.name} ({lang.code})
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123F27] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={() => toggleLanguage(lang.code)}
                        className="accent-[#123F27] w-4 h-4"
                      />
                      <span>{isEnabled ? t('common.enabled') : t('common.disabled')}</span>
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#123F27]/10 text-[11px]">
                    <span className="text-[#687269]">
                      {t('admin.languages.cachedEntries')}: <strong>{lang.cached_entries}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      {lang.cached_entries > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleClearCache(lang.code)}
                          className="text-rose-700 font-semibold hover:underline cursor-pointer"
                        >
                          {t('admin.languages.clearLangCache')}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!isEnabled}
                        onClick={() => setDefaultLang(lang.code)}
                        className={`px-2.5 py-1 rounded-full font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                          isDefault
                            ? 'bg-[#123F27] text-white'
                            : 'bg-white border border-[#123F27]/15 text-[#123F27] hover:bg-[#EAF3DF]'
                        }`}
                      >
                        {isDefault ? t('common.default') : t('account.setDefault')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <Button onClick={() => void handleSave()} isLoading={isSaving}>
              {t('admin.languages.saveLanguageSettings')}
            </Button>
          </div>
        </div>
      )}

      {/* Live Offline Tester */}
      <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-4 shadow-2xs">
        <h2 className="font-serif-display text-xl font-bold text-[#123F27]">
          {t('admin.languages.testTranslator')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <input
            type="text"
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            placeholder={t('admin.languages.testPlaceholder')}
            className="md:col-span-7 px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm focus:border-[#4D8B38] focus:outline-none"
          />
          <select
            value={testTarget}
            onChange={(e) => setTestTarget(e.target.value as LanguageCode)}
            className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-[#FAF8EF] border border-[#123F27]/15 text-sm font-semibold text-[#123F27]"
          >
            <option value="hi">हिंदी (hi)</option>
            <option value="te">తెలుగు (te)</option>
            <option value="ml">മലയാളം (ml)</option>
            <option value="ta">தமிழ் (ta)</option>
            <option value="kn">ಕನ್ನಡ (kn)</option>
          </select>
          <Button
            className="md:col-span-2 w-full"
            isLoading={isTesting}
            leftIcon={<Send className="w-3.5 h-3.5" />}
            onClick={() => void handleTestTranslate()}
          >
            {t('admin.languages.translateNow')}
          </Button>
        </div>
        {testResult && (
          <div
            lang={testTarget}
            className="p-4 rounded-2xl bg-[#FAF8EF] border border-[#4D8B38]/25 space-y-1"
          >
            <div className="text-sm font-semibold text-[#123F27]">{testResult}</div>
            {testMeta && <div className="text-[11px] text-[#687269]">{testMeta}</div>}
          </div>
        )}
      </div>

      {/* Recent Failures */}
      <div className="bg-white rounded-3xl border border-[#123F27]/12 p-5 sm:p-6 space-y-3 shadow-2xs">
        <h2 className="font-serif-display text-xl font-bold text-[#123F27] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#D9B65D]" />
          <span>{t('admin.languages.recentFailures')}</span>
        </h2>
        {failures.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#687269]">{t('admin.languages.noFailures')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#123F27]/10 text-[#687269] uppercase tracking-wider text-[10px]">
                  <th className="py-2 pr-3">{tr('Pair')}</th>
                  <th className="py-2 pr-3">{tr('Sample Text')}</th>
                  <th className="py-2 pr-3">{tr('Reason')}</th>
                  <th className="py-2">{tr('Time')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#123F27]/8">
                {failures.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-[#123F27]">
                      {f.source_lang} → {f.target_lang}
                    </td>
                    <td className="py-2 pr-3 max-w-xs truncate">{f.sample_text}</td>
                    <td className="py-2 pr-3 text-rose-700">{f.reason}</td>
                    <td className="py-2 text-[#687269] whitespace-nowrap">
                      {f.created_at ? new Date(f.created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
