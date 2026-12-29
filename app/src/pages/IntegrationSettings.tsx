import type { DiscordPresenceOptions } from '@bitchord/shared/bridge';
import { Clapperboard, Image, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { APPLE_ORIGINS, useAppleAccess } from '@/data/apple/artistArt';
import { useAppleSettings } from '@/data/apple/motionArt';
import { useHostAccess } from '@/extension/useHostAccess';
import { LYRIC_EXTENSION_ORIGINS } from '@/lyrics/http';
import { useSpotifySettings } from '@/data/spotify/canvas';
import { t, useT } from '@/i18n';
import {
  useDiscord,
  useDiscordConnect,
  useDiscordDisconnect,
  useDiscordEnabled,
  useDiscordOptions,
  type DiscordStatus,
} from '@/extension/useDiscord';
import {
  openSpotifySignIn,
  useRefreshSpotifyAuth,
  useSetSpotifyConnected,
  useSpotifyAuth,
  type SpotifyAuthStatus,
} from '@/extension/useSpotifyAuth';
import { settingsUi } from './settingsStyles';
import { LiquidSwitch } from '@/components/LiquidSwitch';
import { Select } from '@/components/Select';

/** Allowed, or an Allow button that opens the extension's permission page. */
function HostAccessValue({ access, request }: ReturnType<typeof useHostAccess>) {
  const translate = useT();
  const text = {
    checking: translate('common.checking'),
    unavailable: translate('common.needsExtension'),
    granted: translate('account.allowed'),
    needed: translate('account.notAllowed'),
  }[access];
  return (
    <span className={settingsUi.value}>
      <span>{text}</span>
      {access === 'needed' && (
        <button className={settingsUi.inlineButton} onClick={request}>
          {translate('common.allow')}
        </button>
      )}
    </span>
  );
}

/** The Apple Music section's access row: one grant covers artist art and animated artwork. */
export function AppleMusicIntegration() {
  return <HostAccessValue {...useAppleAccess()} />;
}

/** The Apple Music section's switches. Neither needs an Apple Music account. */
export function AppleMusicToggles() {
  const translate = useT();
  const { artistArt, motion, setArtistArt, setMotion } = useAppleSettings();
  return (
    <>
      <Toggle
        label={translate('appearance.artistArt')}
        detail={translate('appearance.artistArtDetail')}
        icon={<Image size={18} />}
        checked={artistArt}
        onChange={setArtistArt}
      />
      <Toggle
        label={translate('appearance.animatedArtwork')}
        detail={translate('appearance.animatedArtworkDetail')}
        icon={<Sparkles size={18} />}
        checked={motion}
        onChange={setMotion}
      />
    </>
  );
}

/**
 * The lyric sources a page can't ask itself (KuGou, Genius…), as in the
 * Lyrics dialog. Apple's hosts are granted under Apple Music, so they aren't
 * asked for twice.
 */
const LYRIC_ONLY_ORIGINS = LYRIC_EXTENSION_ORIGINS.filter((o) => !APPLE_ORIGINS.includes(o));
export function LyricSourcesAccess() {
  return <HostAccessValue {...useHostAccess(LYRIC_ONLY_ORIGINS)} />;
}

/** The Spotify row's words and button (SpotifyLibraryScreen's states). */
export function SpotifyIntegration() {
  const translate = useT();
  const auth = useSpotifyAuth();
  const connect = useSetSpotifyConnected();
  const retry = useRefreshSpotifyAuth();
  if (auth.state !== 'ready') return <span className={settingsUi.value}>{spotifyText(auth)}</span>;
  const { browserSignedIn, connected, signedIn } = auth.auth;
  const action = !browserSignedIn
    ? { label: translate('common.signIn'), run: openSpotifySignIn }
    : !connected
      ? { label: translate('common.connect'), run: () => connect.mutate(true) }
      : !signedIn
        ? { label: translate('common.retry'), run: () => retry.mutate() }
        : { label: translate('common.disconnect'), run: () => connect.mutate(false) };
  return (
    <span className={settingsUi.value}>
      <span title={auth.auth.problem ?? undefined}>{spotifyText(auth)}</span>
      <button className={settingsUi.inlineButton} onClick={action.run} disabled={connect.isPending || retry.isPending}>
        {action.label}
      </button>
    </span>
  );
}

function spotifyText(auth: SpotifyAuthStatus): string {
  if (auth.state === 'checking') return t('common.checking');
  if (auth.state === 'unavailable') return t('common.notAvailable');
  const { browserSignedIn, connected, signedIn, user } = auth.auth;
  if (!browserSignedIn) return t('account.spotifyNotSigned');
  if (!connected) return t('common.disconnected');
  return signedIn ? t('account.signedInAs', { name: user?.name ?? t('account.yourAccount') }) : t('account.spotifyNoAccount');
}

export function DiscordIntegration() {
  const translate = useT();
  const status = useDiscord();
  const connect = useDiscordConnect();
  const disconnect = useDiscordDisconnect();
  const text = discordText(status);
  if (status.state !== 'ready' || !status.discord.available) return <span className={settingsUi.value}>{text}</span>;
  const connected = status.discord.connected;
  return (
    <span className={settingsUi.value}>
      <span title={status.discord.problem ?? undefined}>{text}</span>
      <button
        className={settingsUi.inlineButton}
        onClick={() => (connected ? disconnect.mutate() : connect.mutate())}
        disabled={connect.isPending || disconnect.isPending}
      >
        {connected ? translate('common.disconnect') : translate('common.connect')}
      </button>
    </span>
  );
}

function discordText(status: DiscordStatus): string {
  if (status.state === 'checking') return t('common.checking');
  if (status.state === 'unavailable') return t('account.discordNotInBuild');
  const { available, connected, enabled, user, gateway, problem } = status.discord;
  if (!available) return t('account.discordNotInBuild');
  if (!connected || !user) return t('common.notConnected');
  if (!enabled) return t('account.discordPresenceOff', { name: user.name });
  if (gateway === 'error') return problem ?? t('account.discordCouldnt');
  if (gateway === 'ready') return t('account.discordShowing', { name: user.name });
  if (gateway === 'connecting') return t('account.discordConnecting', { name: user.name });
  return t('account.discordOn', { name: user.name });
}

export function Toggle({
  label,
  detail,
  icon,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  detail?: string;
  icon?: ReactNode;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`${settingsUi.controlRow} ${disabled ? 'opacity-50' : ''}`}>
      {icon && (
        <span className={settingsUi.rowIcon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={settingsUi.rowText}>
        <span>{label}</span>
        {detail && <span className={settingsUi.rowDetail}>{detail}</span>}
      </span>
      <LiquidSwitch checked={checked} disabled={disabled} onChange={onChange} />
    </label>
  );
}

/** Spotify Canvas behind the lyrics; only offered once signed in to Spotify. */
export function CanvasToggle() {
  const translate = useT();
  const auth = useSpotifyAuth();
  const canvas = useSpotifySettings((s) => s.canvas);
  const setCanvas = useSpotifySettings((s) => s.setCanvas);
  if (auth.state !== 'ready' || !auth.auth.signedIn) return null;
  return (
    <Toggle
      label={translate('account.canvas')}
      detail={translate('account.canvasDetail')}
      icon={<Clapperboard size={18} />}
      checked={canvas}
      onChange={setCanvas}
    />
  );
}

/** Discord presence (prompt §7.3): opt-in, with the one-line warning, then how the card reads. */
export function DiscordSettings() {
  const translate = useT();
  const status = useDiscord();
  const setEnabled = useDiscordEnabled();
  const options = useDiscordOptions((s) => s.options);
  const set = useDiscordOptions((s) => s.set);
  const showAudioQuality = useDiscordOptions((s) => s.showAudioQuality);
  const setShowAudioQuality = useDiscordOptions((s) => s.setShowAudioQuality);
  if (status.state !== 'ready' || !status.discord.available || !status.discord.connected) return null;
  const on = status.discord.enabled;
  const activityTypes: { value: DiscordPresenceOptions['activityType']; label: string }[] = [
    { value: 'listening', label: translate('account.listeningTo') },
    { value: 'playing', label: translate('account.playing') },
    { value: 'watching', label: translate('account.watching') },
    { value: 'competing', label: translate('account.competing') },
  ];
  const statuses: { value: DiscordPresenceOptions['status']; label: string }[] = [
    { value: 'online', label: translate('account.online') },
    { value: 'idle', label: translate('account.idle') },
    { value: 'dnd', label: translate('account.dnd') },
    { value: 'invisible', label: translate('account.invisible') },
  ];
  return (
    <>
      <section className={settingsUi.group}>
        <Toggle label={translate('account.showPlaying')} checked={on} onChange={(v) => setEnabled.mutate(v)} />
        {on && (
          <>
            <label className={settingsUi.controlRow}>
              <span>{translate('account.activity')}</span>
              <Select
                label={translate('account.activity')}
                value={options.activityType}
                options={activityTypes}
                onChange={(activityType) => set({ activityType })}
              />
            </label>
            <label className={settingsUi.controlRow}>
              <span>{translate('common.name')}</span>
              <input
                className={settingsUi.input}
                placeholder="Plavia"
                value={options.activityName}
                onChange={(e) => set({ activityName: e.currentTarget.value })}
              />
            </label>
            <label className={settingsUi.controlRow}>
              <span>{translate('common.status')}</span>
              <Select label={translate('common.status')} value={options.status} options={statuses} onChange={(status) => set({ status })} />
            </label>
            <Toggle
              label={translate('account.leadWithSong')}
              detail={translate('account.leadWithSongDetail')}
              checked={options.useDetails}
              onChange={(v) => set({ useDetails: v })}
            />
            <Toggle
              label={translate('account.showAudioQuality')}
              detail={translate('account.showAudioQualityDetail')}
              checked={showAudioQuality}
              onChange={setShowAudioQuality}
            />
            <Toggle label={translate('account.listenButton')} checked={options.button1Visible} onChange={(v) => set({ button1Visible: v })} />
            {options.button1Visible && (
              <label className={settingsUi.controlRow}>
                <span>{translate('account.listenButtonText')}</span>
                <input
                  className={settingsUi.input}
                  placeholder={translate('account.listenPlaceholder')}
                  value={options.button1Text}
                  onChange={(e) => set({ button1Text: e.currentTarget.value })}
                />
              </label>
            )}
            <Toggle label={translate('account.plaviaButton')} checked={options.button2Visible} onChange={(v) => set({ button2Visible: v })} />
            {options.button2Visible && (
              <label className={settingsUi.controlRow}>
                <span>{translate('account.plaviaButtonText')}</span>
                <input
                  className={settingsUi.input}
                  placeholder={translate('account.visitPlavia')}
                  value={options.button2Text}
                  onChange={(e) => set({ button2Text: e.currentTarget.value })}
                />
              </label>
            )}
          </>
        )}
      </section>
      <p className={settingsUi.footer}>{translate('account.discordFooter')}</p>
    </>
  );
}
