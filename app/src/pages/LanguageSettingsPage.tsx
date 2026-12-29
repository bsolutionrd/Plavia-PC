import { Check } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { useLanguagePreference, useLocaleStore, useT, type LanguagePreference } from '@/i18n';
import { settingsUi } from './settingsStyles';

const OPTIONS: { value: LanguagePreference; labelKey: 'languagePage.system' | 'languagePage.spanish' | 'languagePage.english' }[] = [
  { value: 'system', labelKey: 'languagePage.system' },
  { value: 'es', labelKey: 'languagePage.spanish' },
  { value: 'en', labelKey: 'languagePage.english' },
];

/** Settings → Language: system default, Spanish, or English. */
export default function LanguageSettingsPage() {
  const t = useT();
  const preference = useLanguagePreference();
  const setPreference = useLocaleStore((s) => s.setPreference);

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={t('languagePage.title')} back fallback="/settings" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group} role="listbox" aria-label={t('languagePage.title')}>
          {OPTIONS.map((option) => {
            const active = preference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                className={`${settingsUi.controlRow} w-full text-start`}
                onClick={() => setPreference(option.value)}
              >
                <span className={settingsUi.rowLabel}>{t(option.labelKey)}</span>
                {active && <Check size={18} className="flex-none text-key" aria-hidden="true" />}
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
