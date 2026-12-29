import { Download, Quote, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Select } from '@/components/Select';
import { useT } from '@/i18n';
import { setDownloadSettings, useDownloadSettings, type DownloadQuality } from '@/playback/download';
import { Toggle } from './IntegrationSettings';
import { settingsUi } from './settingsStyles';

const QUALITY_DETAILS: Record<DownloadQuality, 'downloadsSettings.detailAuto' | 'downloadsSettings.detailLossless' | 'downloadsSettings.detailHigh' | 'downloadsSettings.detailStandard'> = {
  auto: 'downloadsSettings.detailAuto',
  lossless: 'downloadsSettings.detailLossless',
  high: 'downloadsSettings.detailHigh',
  standard: 'downloadsSettings.detailStandard',
};

/** Downloads: quality tier plus lyrics and animated artwork sidecar preferences. */
export default function DownloadsSettingsPage() {
  const t = useT();
  const quality = useDownloadSettings((s) => s.quality);
  const downloadLyrics = useDownloadSettings((s) => s.downloadLyrics);
  const downloadAnimatedArt = useDownloadSettings((s) => s.downloadAnimatedArt);

  const qualities: { value: DownloadQuality; label: string }[] = [
    { value: 'auto', label: t('downloadsSettings.qualityAuto') },
    { value: 'lossless', label: t('downloadsSettings.qualityLossless') },
    { value: 'high', label: t('downloadsSettings.qualityHigh') },
    { value: 'standard', label: t('downloadsSettings.qualityStandard') },
  ];

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={t('downloads.title')} back fallback="/settings" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group}>
          <label className={settingsUi.controlRow}>
            <span className={settingsUi.rowIcon} aria-hidden="true">
              <Download size={18} />
            </span>
            <span className={settingsUi.rowText}>
              <span>{t('downloadsSettings.quality')}</span>
              <span className={settingsUi.rowDetail}>{t(QUALITY_DETAILS[quality])}</span>
            </span>
            <Select
              label={t('downloadsSettings.quality')}
              value={quality}
              options={qualities}
              onChange={(value) => setDownloadSettings({ quality: value as DownloadQuality })}
            />
          </label>
          <Toggle
            label={t('downloadsSettings.lyricsWithSongs')}
            detail={t('downloadsSettings.lyricsDetail')}
            icon={<Quote size={18} />}
            checked={downloadLyrics}
            onChange={(on) => setDownloadSettings({ downloadLyrics: on })}
          />
          <Toggle
            label={t('downloadsSettings.animatedArt')}
            detail={t('downloadsSettings.animatedArtDetail')}
            icon={<Sparkles size={18} />}
            checked={downloadAnimatedArt}
            onChange={(on) => setDownloadSettings({ downloadAnimatedArt: on })}
          />
        </section>
      </div>
    </div>
  );
}
