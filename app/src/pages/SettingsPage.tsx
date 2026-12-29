import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { ChevronRight, Download, Languages, Laptop, Monitor, Palette, PlayCircle, Puzzle, Search, User, Users, Video, X } from 'lucide-react';
import { ensureAddonsLoaded, useAddons } from '@/addons/store';
import { config } from '@/config';
import { desktop } from '@/desktop';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { useLanguagePreference, useT } from '@/i18n';
import { useParty } from '@/party/useParty';
import { useConnect } from '@/connect/session';
import { useSoftwareUpdate } from '@/shell/softwareUpdate';
import { VersionNotesDialog } from '@/shell/VersionNotesDialog';
import { settingsUi } from './settingsStyles';

export function Glyph({ Icon, color, ink }: { Icon: ComponentType<{ size?: number }>; color: string; ink?: string }) {
  return (
    <span className={settingsUi.integrationIcon} style={{ backgroundColor: color, ...(ink && { color: ink }) }}>
      <Icon size={15} />
    </span>
  );
}

export function LinkRow({ to, icon, title, value }: { to: string; icon?: ReactNode; title: string; value?: string | null }) {
  return (
    <PrefetchLink to={to} className={`${icon ? settingsUi.integration : settingsUi.integrationPlain} ${settingsUi.linkRow}`}>
      {icon}
      <span className={settingsUi.integrationName}>{title}</span>
      <span className={settingsUi.value}>
        {value}
        <ChevronRight size={16} />
      </span>
    </PrefetchLink>
  );
}

/** A grouped card of navigation rows. */
function Card({ children, className = 'mb-4' }: { children: ReactNode; className?: string }) {
  return <section className={`${settingsUi.group} ${className}`.trim()}>{children}</section>;
}

/** Settings -> Addons, with how many are on. */
function AddonsLinkRow() {
  const t = useT();
  const sources = useAddons((s) => s.sources);
  const loaded = useAddons((s) => s.loaded);
  useEffect(() => void ensureAddonsLoaded(), []);
  const on = sources.filter((s) => s.enabled).length;
  const value = !loaded ? null : sources.length === 0 ? t('common.none') : t('settings.addonsOn', { count: on });
  return <LinkRow to="/settings/addons" icon={<Puzzle size={20} />} title={t('settings.addons')} value={value} />;
}

/** Settings -> Connect to Phone, under Listen Together as on the phone. */
function ConnectLinkRow() {
  const t = useT();
  const snapshot = useConnect((s) => s.snapshot);
  const connected = snapshot?.devices.filter((d) => d.connected) ?? [];
  const value = !snapshot?.enabled
    ? t('settings.connectOff')
    : connected.length
      ? t('settings.connectedTo', { name: connected.map((d) => d.name).join(', ') })
      : t('settings.connectHint');
  return <LinkRow to="/settings/connect" icon={<Laptop size={20} />} title={t('settings.connectPhone')} value={value} />;
}

const DEVELOPER_HREF = 'https://github.com/bsolutionrd';
const DESKTOP_DEVELOPER_HREF = 'https://github.com/bsolutionrd/Plavia-PC/graphs/contributors';

/** Main settings page, mirroring the Android SettingsSheet layout. */
export default function SettingsPage() {
  const t = useT();
  const preference = useLanguagePreference();
  const party = useParty();
  // The desktop app's own version (from the main process); null on the web.
  const appVersion = useSoftwareUpdate()?.currentVersion ?? null;
  const [notesOpen, setNotesOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const match = (title: string) => !q || title.toLowerCase().includes(q);
  const desktopDetail = desktop?.platform === 'darwin' ? t('settings.menuBar') : t('settings.systemTray');
  const languageValue =
    preference === 'es' ? t('settings.spanish') : preference === 'en' ? t('settings.english') : t('settings.languageValueSystem');
  const accountMatch = match(t('settings.accounts')) || match(t('settings.accountIntegrations'));
  const listenTogetherMatch = match(t('settings.listenTogether')) || match('Listen Together') || match('Escuchar juntos');
  const addonsMatch = config.desktop && (match(t('settings.addons')) || match(t('settings.sources')));
  const desktopMatch =
    config.desktop && (match(t('settings.desktop')) || match('Desktop') || match(t('settings.tray')) || match(t('settings.menuBar')));
  const playbackMatch =
    match(t('settings.playback')) ||
    match('Playback') ||
    match('Reproducción') ||
    (config.desktop && (match('Bit-Perfect') || match('Bit Perfect') || match('DAC') || match('WASAPI')));
  const languageMatch =
    match(t('settings.language')) ||
    match('Language') ||
    match('Idioma') ||
    match(t('settings.spanish')) ||
    match(t('settings.english'));
  const generalMatch =
    addonsMatch ||
    desktopMatch ||
    playbackMatch ||
    languageMatch ||
    [t('settings.downloads'), t('settings.content'), t('settings.appearance'), 'Downloads', 'Descargas', 'Content Preference', 'Appearance', 'Apariencia', 'Reproducción'].some(
      (title) => match(title),
    );
  const connectMatch =
    config.desktop && (match(t('settings.connectPhone')) || match('Connect to Phone') || match('Conectar con el teléfono'));
  const anyMatch = accountMatch || listenTogetherMatch || connectMatch || generalMatch;
  const colophon = [
    { label: t('settings.github'), href: 'https://github.com/bsolutionrd/Plavia-PC' },
    { label: t('settings.developer'), href: desktop || config.desktop ? DESKTOP_DEVELOPER_HREF : DEVELOPER_HREF },
    { label: t('settings.sponsors'), href: 'https://github.com/sponsors/bsolutionrd' },
    { label: t('settings.website'), href: 'https://plavia.perezsystems.com/' },
  ];

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={t('settings.title')} />
      <div className={settingsUi.body}>
        <div className="relative mb-3">
          <form className="relative flex items-center" role="search" onSubmit={(e) => e.preventDefault()}>
            <Search size={15} strokeWidth={2.4} className="pointer-events-none absolute left-2.5 text-secondary" aria-hidden="true" />
            <input
              className="h-[38px] w-full rounded-pill border border-search-border bg-page pt-1.5 pr-[30px] pb-[5px] pl-7 type-body text-primary placeholder:text-tertiary [&::-webkit-search-cancel-button]:hidden"
              type="search"
              value={query}
              placeholder={t('settings.search')}
              aria-label={t('settings.search')}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
            {query && (
              <button
                type="button"
                className="absolute right-[9px] grid size-4 place-items-center rounded-full bg-tertiary text-page"
                aria-label={t('common.clear')}
                onClick={() => setQuery('')}
              >
                <X size={12} strokeWidth={3} />
              </button>
            )}
          </form>
        </div>

        {/* Accounts */}
        {(accountMatch || listenTogetherMatch || connectMatch) && (
          <>
            <h2 className={settingsUi.sectionHeaderFirst}>{t('settings.accounts')}</h2>
            <Card>
              {accountMatch && (
                <LinkRow
                  to="/settings/account"
                  icon={<User size={20} />}
                  title={t('settings.accountIntegrations')}
                  value={t('settings.accountValue')}
                />
              )}
              {listenTogetherMatch && (
                <LinkRow
                  to="/settings/listen-together"
                  icon={<Users size={20} />}
                  title={t('settings.listenTogether')}
                  value={party.code ? t('settings.inParty', { code: party.code }) : t('settings.listenSync')}
                />
              )}
              {connectMatch && <ConnectLinkRow />}
            </Card>
          </>
        )}

        {/* General settings */}
        {generalMatch && (
          <Card>
            {addonsMatch && <AddonsLinkRow />}
            {(match(t('settings.downloads')) || match('Downloads') || match('Descargas')) && (
              <LinkRow to="/settings/downloads" icon={<Download size={20} />} title={t('settings.downloads')} value={t('settings.offlinePlayback')} />
            )}
            {playbackMatch && (
              <LinkRow to="/settings/playback" icon={<PlayCircle size={20} />} title={t('settings.playback')} value={t('settings.playbackValue')} />
            )}
            {(match(t('settings.content')) || match('Content Preference')) && (
              <LinkRow to="/settings/content" icon={<Video size={20} />} title={t('settings.content')} value={t('settings.musicOnly')} />
            )}
            {(match(t('settings.appearance')) || match('Appearance')) && (
              <LinkRow to="/settings/appearance" icon={<Palette size={20} />} title={t('settings.appearance')} value={t('settings.themeArtwork')} />
            )}
            {languageMatch && (
              <LinkRow to="/settings/language" icon={<Languages size={20} />} title={t('settings.language')} value={languageValue} />
            )}
            {desktopMatch && (
              <LinkRow to="/settings/desktop" icon={<Monitor size={20} />} title={t('settings.desktop')} value={desktopDetail} />
            )}
          </Card>
        )}

        {q && !anyMatch && (
          <p className="py-10 text-center type-body text-secondary">{t('settings.noMatch', { query: query.trim() })}</p>
        )}

        {!q && (
          <footer className="mt-6 mb-2 text-center type-caption-1 leading-[18px] text-secondary">
            <p className="flex flex-wrap items-center justify-center gap-x-2">
              {appVersion ? (
                <button
                  type="button"
                  onClick={() => setNotesOpen(true)}
                  className="cursor-pointer rounded-xs transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
                  title={t('settings.whatsNew')}
                >
                  {t('settings.plaviaDesktop')} v{appVersion}
                </button>
              ) : (
                <span>{t('settings.plaviaDesktop')}</span>
              )}
              {colophon.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-key underline"
                  onClick={(e) => {
                    if (desktop?.openExternal) {
                      e.preventDefault();
                      desktop.openExternal(link.href);
                    }
                  }}
                >
                  {link.label}
                </a>
              ))}
            </p>
            <p>{t('settings.colophonBackend')}</p>
          </footer>
        )}
      </div>
      {notesOpen && appVersion && <VersionNotesDialog version={appVersion} onClose={() => setNotesOpen(false)} />}
    </div>
  );
}
