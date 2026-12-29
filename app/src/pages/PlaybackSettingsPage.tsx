import { AudioLines, AudioWaveform, Gauge, ListMusic, MonitorSmartphone, RefreshCw, Speaker } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Select } from '@/components/Select';
import { config } from '@/config';
import {
  BIT_PERFECT_HIDDEN,
  isBitPerfectBypassActive,
  isBitPerfectEligibleDevice,
  isBluetoothOutputDevice,
  useDesktopSettings,
  useExclusiveCapabilities,
  useExclusiveDevices,
  useExclusiveSupported,
  useSetDesktopSettings,
} from '@/desktop';
import { useResolvedLanguage, useT } from '@/i18n';
import { useParty } from '@/party/listenTogether';
import { AUTOMIX_BARS } from '@/playback/automix/choices';
import { useTurnOnAutomix } from '@/shell/AutomixWarning';
import { BitPerfectMark } from '@/shell/QualityBadge';
import { CROSSFADE_CHOICES, usePlayer } from '@/state/player';
import { Toggle } from './IntegrationSettings';
import { settingsUi } from './settingsStyles';

const AUTO_EXTERNAL_VALUE = '__auto__';

function formatRateKhz(hz: number): string {
  if (!hz) return '';
  const khz = hz / 1000;
  return Number.isInteger(khz) ? `${khz} kHz` : `${khz.toFixed(1)} kHz`;
}

/** Playback settings: autoplay, crossfade, automix, nerd stats, and experimental direct DAC output. */
export default function PlaybackSettingsPage() {
  const t = useT();
  const locale = useResolvedLanguage();
  const autoplay = usePlayer((s) => s.autoplay);
  const crossfadeSec = usePlayer((s) => s.crossfadeSec);
  const automix = usePlayer((s) => s.automix);
  const automixBars = usePlayer((s) => s.automixBars);
  const showNerdStats = usePlayer((s) => s.showNerdStats);
  const syncSong = usePlayer((s) => s.syncSong);
  const { setAutoplay, setCrossfade, setAutomix, setAutomixBars, setShowNerdStats, setSyncSong } = usePlayer.getState();
  const automixWarning = useTurnOnAutomix();

  const settings = useDesktopSettings();
  const set = useSetDesktopSettings();
  const capabilities = useExclusiveCapabilities();
  const caps = capabilities.data;
  const exclusiveSupported = useExclusiveSupported();
  const exclusiveOn = settings.data?.bitPerfectAudio ?? false;
  const deviceId = settings.data?.bitPerfectDeviceId ?? null;
  const exclusiveState = usePlayer((s) => s.exclusiveState);
  // Windows-only (WASAPI Exclusive): macOS and Linux never see this section.
  // Hidden for now (BIT_PERFECT_HIDDEN in desktop.ts).
  const supportsPlatformAudio = !BIT_PERFECT_HIDDEN && config.desktop && caps?.backend === 'wasapi';

  const devices = useExclusiveDevices(Boolean(supportsPlatformAudio && exclusiveSupported.data));

  useEffect(() => {
    if (!supportsPlatformAudio || !exclusiveSupported.data || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
    const onChange = () => void devices.refetch();
    navigator.mediaDevices.addEventListener?.('devicechange', onChange);
    return () => navigator.mediaDevices.removeEventListener?.('devicechange', onChange);
  }, [devices, exclusiveSupported.data, supportsPlatformAudio]);

  const deviceOptions = useMemo(() => {
    const list = devices.data ?? [];
    const options: { value: string; label: string }[] = [
      { value: AUTO_EXTERNAL_VALUE, label: t('playback.autoExternal') },
    ];
    const selectable = list.filter(isBitPerfectEligibleDevice);
    for (const d of selectable) {
      const tags: string[] = [];
      if (d.isExternal) tags.push(/usb/i.test(d.enumerator) ? 'USB' : t('playback.external'));
      if (d.isDefault) tags.push(t('playback.default'));
      const suffix = tags.length ? ` · ${tags.join(', ')}` : '';
      options.push({ value: d.id, label: `${d.name}${suffix}` });
    }
    if (deviceId && !selectable.some((d) => d.id === deviceId)) {
      options.push({ value: deviceId, label: t('playback.disconnected') });
    }
    return options;
  }, [deviceId, devices.data, locale, t]);

  const activeSummary = useMemo(() => {
    if (caps && !caps.supported) {
      return caps.reason ?? t('playback.unavailableOn', { backend: caps.backendLabel, os: caps.osName });
    }
    if (!exclusiveOn) return t('playback.statusOff');
    if (exclusiveState?.active) {
      return t('playback.statusActive', {
        backend: caps?.backendLabel ?? t('extension.direct'),
        device: exclusiveState.deviceName,
        bits: exclusiveState.outputBitDepth,
        rate: formatRateKhz(exclusiveState.outputSampleRateHz),
      });
    }
    const list = devices.data ?? [];
    const extCount = list.filter(isBitPerfectEligibleDevice).length;
    if (!deviceId && list.some((d) => d.isDefault && isBluetoothOutputDevice(d)) && extCount === 0) {
      return t('playback.statusBluetooth');
    }
    if (!deviceId && extCount === 0) {
      return t('playback.statusWaiting');
    }
    return t('playback.statusStandby');
  }, [caps, deviceId, devices.data, exclusiveOn, exclusiveState, locale, t]);

  const mixerBypassed = isBitPerfectBypassActive({
    bitPerfectAudio: exclusiveOn,
    supported: Boolean(supportsPlatformAudio && exclusiveSupported.data),
    exclusiveActive: Boolean(exclusiveState?.active),
    deviceId,
    devices: devices.data ?? [],
  });

  // In a Listen Together party every track change is a straight cut (state/player.ts, syncPartyMixing).
  const inParty = useParty((state) => !!state.code);
  const mixingHeld = mixerBypassed || inParty;
  // Automix overrides the crossfade length, so that row greys out while it is on.
  const crossfadeHeld = mixingHeld || automix;

  const reloadForModeSwitch = () => {
    void import('@/state/player').then((m) => m.rebindAudioOutputMode());
  };

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={t('playback.title')} back fallback="/settings" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group}>
          <Toggle
            label={t('playback.autoplay')}
            detail={t('playback.autoplayDetail')}
            icon={<ListMusic size={18} />}
            checked={autoplay}
            onChange={setAutoplay}
          />
          <label
            className={`${settingsUi.controlRow} ${crossfadeHeld ? 'cursor-not-allowed opacity-50 hover:bg-transparent' : ''}`}
          >
            <span className={settingsUi.rowIcon} aria-hidden="true">
              <AudioLines size={18} />
            </span>
            <span className={settingsUi.rowText}>
              <span>{t('playback.crossfade')}</span>
              {mixerBypassed ? (
                <span className={settingsUi.rowDetail}>{t('playback.crossfadeBitPerfect')}</span>
              ) : inParty ? (
                <span className={settingsUi.rowDetail}>{t('playback.crossfadeParty')}</span>
              ) : (
                automix && <span className={settingsUi.rowDetail}>{t('playback.crossfadeAutomix')}</span>
              )}
            </span>
            <Select<number>
              label={t('playback.crossfade')}
              value={crossfadeSec}
              disabled={crossfadeHeld}
              options={CROSSFADE_CHOICES.map((seconds) => ({
                value: seconds,
                label: seconds === 0 ? t('common.off') : t('common.seconds', { count: seconds }),
              }))}
              onChange={setCrossfade}
            />
          </label>
          <Toggle
            label={t('playback.automix')}
            detail={t('playback.automixDetail')}
            icon={<AudioWaveform size={18} />}
            checked={automix}
            disabled={mixingHeld}
            onChange={(on) => (on ? automixWarning.turnOn() : setAutomix(false))}
          />
          {automixWarning.dialog}
          {automix && (
            <label
              className={`${settingsUi.controlRow} ${mixingHeld ? 'cursor-not-allowed opacity-50 hover:bg-transparent' : ''}`}
            >
              <span className={settingsUi.rowIcon} aria-hidden="true">
                <AudioWaveform size={18} />
              </span>
              <span className={settingsUi.rowText}>
                <span>{t('playback.blendLength')}</span>
                {mixerBypassed ? (
                  <span className={settingsUi.rowDetail}>{t('playback.blendResumeMixer')}</span>
                ) : (
                  inParty && <span className={settingsUi.rowDetail}>{t('playback.blendResumeParty')}</span>
                )}
              </span>
              <Select
                label={t('playback.blendLength')}
                value={automixBars}
                disabled={mixingHeld}
                options={AUTOMIX_BARS.map((bars) => ({ value: bars, label: t('playback.upToBars', { count: bars }) }))}
                onChange={setAutomixBars}
              />
            </label>
          )}
          <Toggle
            label={t('playback.nerdStats')}
            detail={t('playback.nerdStatsDetail')}
            icon={<Gauge size={18} />}
            checked={showNerdStats}
            onChange={setShowNerdStats}
          />
          <Toggle
            label={t('playback.syncSong')}
            detail={t('playback.syncSongDetail')}
            icon={<MonitorSmartphone size={18} />}
            checked={syncSong}
            onChange={setSyncSong}
          />
        </section>
        {automix && (
          <p className={`${settingsUi.footer} ${mixingHeld ? 'opacity-50' : ''}`}>{t('playback.automixFooter')}</p>
        )}

        {supportsPlatformAudio && (
          <div className="mt-5">
            <h2 className={settingsUi.sectionHeader}>
              {t('playback.experimental', { os: caps?.osName ?? t('settings.desktop') })}
            </h2>
            <section className={settingsUi.group}>
              <Toggle
                label={t('playback.passThrough', { backend: caps?.backendLabel ?? 'Exclusive' })}
                detail={t('playback.passThroughDetail')}
                icon={<BitPerfectMark className="h-3 w-[18px]" />}
                checked={exclusiveOn}
                disabled={!exclusiveSupported.data}
                onChange={(on) => {
                  set.mutate({ bitPerfectAudio: on }, { onSuccess: reloadForModeSwitch });
                }}
              />

              {(exclusiveSupported.data || !caps?.supported) && (
                <>
                  {exclusiveSupported.data && (
                    <label className={settingsUi.controlRow}>
                      <span className={settingsUi.rowIcon} aria-hidden="true">
                        <Speaker size={18} />
                      </span>
                      <span className={settingsUi.rowLabel}>{t('playback.outputDac')}</span>
                      <Select<string>
                        label={t('playback.outputDac')}
                        value={deviceId ?? AUTO_EXTERNAL_VALUE}
                        options={deviceOptions}
                        onChange={(next) => {
                          const normalized = next === AUTO_EXTERNAL_VALUE ? null : next;
                          set.mutate({ bitPerfectDeviceId: normalized }, { onSuccess: reloadForModeSwitch });
                        }}
                      />
                    </label>
                  )}

                  <div className={settingsUi.controlRow}>
                    <span className={settingsUi.rowIcon} aria-hidden="true">
                      <RefreshCw size={18} />
                    </span>
                    <span className={settingsUi.rowLabel}>
                      <span className="block">{t('common.status')}</span>
                      <span className="mt-0.5 block type-caption-1 font-normal text-secondary">{activeSummary}</span>
                    </span>
                    {exclusiveSupported.data && (
                      <button
                        type="button"
                        className="cursor-pointer rounded-[6px] bg-quaternary px-2.5 py-1 type-caption-1 text-primary hover:brightness-125"
                        onClick={() => void devices.refetch()}
                      >
                        {t('common.refresh')}
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>
            <p className={settingsUi.footer}>{t('playback.bitPerfectFooter')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
