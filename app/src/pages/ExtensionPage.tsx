import { ChevronRight } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { FaChrome, FaFirefoxBrowser } from 'react-icons/fa';
import { SiDiscord, SiSpotify, SiYoutubemusic } from 'react-icons/si';
import type { Capability } from '@bitchord/shared/bridge';
import { PageHeader } from '@/components/PageHeader';
import { config } from '@/config';
import { useExtension, type ExtensionStatus } from '@/extension/useExtension';
import { downloadUrl, useExtensionUpdate, usePublishedExtension, type PublishedExtension } from '@/extension/useExtensionUpdate';
import { useYtAuth, type YtAuthStatus } from '@/extension/useYtAuth';
import { t, useT } from '@/i18n';
import { PrefetchLink } from '@/components/PrefetchLink';
import { DiscordIntegration, SpotifyIntegration } from './IntegrationSettings';
import { settingsUi } from './settingsStyles';

type Browser = 'chrome' | 'firefox';

interface Download {
  browser: Browser;
  title: string;
  detail: string;
  href: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
  steps: string[];
  updateSteps: string[];
}

/**
 * The two builds, as published (extension.json): the zip and the folder in it
 * carry the version, "bitchord-extension-chrome (0.4.3)". Before that file
 * has loaded, the configured URLs and the unversioned names stand in.
 */
function downloadsFor(published: PublishedExtension | null): Download[] {
  const folder = (browser: Browser) => `bitchord-extension-${browser}${published ? ` (${published.version})` : ''}`;
  return [
    {
      browser: 'chrome',
      title: t('extension.downloadChrome'),
      detail: t('extension.chromeDetail'),
      href: published ? downloadUrl(published.files.chrome) : config.extensionChromeUrl,
      Icon: FaChrome,
      steps: [
        t('extension.chromeStep1', { folder: folder('chrome') }),
        t('extension.chromeStep2'),
        t('extension.chromeStep3'),
        t('extension.chromeStep4'),
      ],
      updateSteps: [
        t('extension.chromeUpdate1', { folder: folder('chrome') }),
        t('extension.chromeUpdate2'),
        t('extension.chromeUpdate3'),
      ],
    },
    {
      browser: 'firefox',
      title: t('extension.downloadFirefox'),
      detail: t('extension.firefoxDetail'),
      href: published ? downloadUrl(published.files.firefox) : config.extensionFirefoxUrl,
      Icon: FaFirefoxBrowser,
      steps: [
        t('extension.firefoxStep1', { folder: folder('firefox') }),
        t('extension.firefoxStep2'),
        t('extension.firefoxStep3'),
        t('extension.firefoxStep4'),
      ],
      updateSteps: [
        t('extension.firefoxUpdate1', { folder: folder('firefox') }),
        t('extension.firefoxUpdate2'),
        t('extension.firefoxUpdate3'),
      ],
    },
  ];
}

/** The browser this page is open in, to put its download first. */
const currentBrowser: Browser = /firefox/i.test(navigator.userAgent) ? 'firefox' : 'chrome';

interface Integration {
  name: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
  capability: Capability;
  /** What the row says when the extension serves this integration. */
  ready: () => string;
}

const INTEGRATIONS: Integration[] = [
  { name: 'YouTube Music', Icon: SiYoutubemusic, color: '#ff0033', capability: 'yt', ready: () => t('extension.playbackReady') },
  { name: 'Spotify', Icon: SiSpotify, color: '#1ed760', capability: 'spotify', ready: () => t('common.notConnected') },
  { name: 'Discord', Icon: SiDiscord, color: '#5865f2', capability: 'discord', ready: () => t('common.off') },
];

/** YouTube Music's row: who requests act as, once the extension reports it. */
function youtubeStatus(auth: YtAuthStatus): string | null {
  if (auth.state !== 'ready') return null;
  const { browserSignedIn, connected, active } = auth.auth;
  if (!browserSignedIn) return t('extension.playbackReady');
  if (!connected) return t('common.disconnected');
  return active ? t('account.signedInAs', { name: active.name }) : t('extension.signedInUnread');
}

/** One integration's state, honest about what this extension version can do. */
function integrationStatus(status: ExtensionStatus, integration: Integration, auth: YtAuthStatus): string {
  if (status.state === 'checking') return t('common.checking');
  if (status.state === 'missing') return t('common.needsExtension');
  if (!status.extension.info.capabilities.includes(integration.capability)) return t('common.notAvailable');
  return (integration.capability === 'yt' && youtubeStatus(auth)) || integration.ready();
}

export default function ExtensionPage() {
  const translate = useT();
  const status = useExtension();
  const update = useExtensionUpdate();
  const DOWNLOADS = downloadsFor(usePublishedExtension());
  const auth = useYtAuth();
  const [chosen, setChosen] = useState<Browser | null>(null);
  const [updating, setUpdating] = useState(false);
  const downloads = [...DOWNLOADS].sort((a, b) => Number(b.browser === currentBrowser) - Number(a.browser === currentBrowser));
  const installedBrowser: Browser | null =
    status.state === 'present' ? (status.extension.info.browser === 'firefox' ? 'firefox' : 'chrome') : null;
  const forUpdate = DOWNLOADS.find((d) => d.browser === (installedBrowser ?? currentBrowser))!;
  const steps = DOWNLOADS.find((d) => d.browser === chosen)?.steps;
  const settingsBlurb = translate('extension.settingsBlurb');
  const settingsLabel = translate('settings.title');
  const settingsAt = settingsBlurb.lastIndexOf(settingsLabel);

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={translate('extension.title')} back fallback="/settings" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group} aria-live="polite">
          <div className={settingsUi.row}>
            <span>{translate('common.status')}</span>
            <span className={settingsUi.value}>
              {status.state === 'checking' && translate('common.checking')}
              {status.state === 'missing' && translate('extension.notInstalled')}
              {status.state === 'present' && (
                <>
                  <span className={settingsUi.dot} aria-hidden="true" />
                  {translate('extension.installedVersion', { version: status.extension.info.version })}
                </>
              )}
            </span>
          </div>
          {update.state !== 'unknown' && (
            <div className={settingsUi.row}>
              <span>{translate('extension.latest')}</span>
              <span className={settingsUi.value}>
                v{update.latest.version}
                {update.state === 'current' && translate('extension.upToDate')}
              </span>
            </div>
          )}
          {status.state === 'present' && (
            <div className={settingsUi.row}>
              <span>{translate('extension.connection')}</span>
              <span className={settingsUi.value}>
                {status.extension.bridge.transport === 'external' ? translate('extension.direct') : translate('extension.pageRelay')} ·{' '}
                {status.extension.info.browser === 'firefox' ? 'Firefox' : 'Chromium'}
              </span>
            </div>
          )}
        </section>
        {update.state === 'available' && (
          <>
            <a
              className={`${settingsUi.group} ${settingsUi.download} mt-3`}
              href={forUpdate.href}
              download
              onClick={() => setUpdating(true)}
            >
              <span className={settingsUi.updateDot} aria-hidden="true" />
              <span className={settingsUi.downloadText}>
                <span className={settingsUi.downloadTitle}>{translate('extension.updateTo', { version: update.latest.version })}</span>
                <span className={settingsUi.downloadDetail}>
                  {translate('extension.updateDetail', {
                    installed: update.installed,
                    browser: forUpdate.browser === 'firefox' ? 'Firefox' : 'Chrome',
                  })}
                </span>
              </span>
              <ChevronRight size={16} strokeWidth={2.4} className={settingsUi.chevron} />
            </a>
            {updating && (
              <ol className={settingsUi.steps}>
                {forUpdate.updateSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
          </>
        )}
        <p className={settingsUi.footer}>{translate('extension.purpose')}</p>

        <h2 className={settingsUi.sectionHeader}>{translate('extension.get')}</h2>
        <section className={settingsUi.group}>
          {downloads.map(({ browser, title, detail, href, Icon }) => (
            <a
              key={browser}
              className={settingsUi.download}
              href={href}
              download
              onClick={() => setChosen(browser)}
            >
              <Icon size={28} className="text-primary" />
              <span className={settingsUi.downloadText}>
                <span className={settingsUi.downloadTitle}>{title}</span>
                <span className={settingsUi.downloadDetail}>
                  {detail}
                  {browser === currentBrowser && translate('extension.thisBrowser')}
                </span>
              </span>
              <ChevronRight size={16} strokeWidth={2.4} className={settingsUi.chevron} />
            </a>
          ))}
        </section>
        {steps ? (
          <ol className={settingsUi.steps}>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className={settingsUi.footer}>{translate('extension.pickBrowser')}</p>
        )}

        <h2 className={settingsUi.sectionHeader}>{translate('extension.integrations')}</h2>
        <section className={settingsUi.group}>
          {INTEGRATIONS.map((integration) => (
            <div key={integration.name} className={settingsUi.integration}>
              <span className={settingsUi.integrationIcon} style={{ backgroundColor: integration.color }}>
                <integration.Icon size={15} />
              </span>
              <span className={settingsUi.integrationName}>{integration.name}</span>
              {status.state === 'present' && integration.capability === 'spotify' ? (
                <SpotifyIntegration />
              ) : status.state === 'present' && integration.capability === 'discord' ? (
                <DiscordIntegration />
              ) : (
                <span className={settingsUi.value}>{integrationStatus(status, integration, auth)}</span>
              )}
            </div>
          ))}
        </section>
        {auth.state === 'ready' && auth.auth.problem && (
          <p className={settingsUi.footer}>{translate('extension.ytProblem', { problem: auth.auth.problem })}</p>
        )}
        <p className={settingsUi.footer}>{translate('extension.cookies')}</p>
        <p className={settingsUi.footer}>
          {settingsAt >= 0 ? (
            <>
              {settingsBlurb.slice(0, settingsAt)}
              <PrefetchLink to="/settings" className={settingsUi.inlineLink}>
                {settingsLabel}
              </PrefetchLink>
              {settingsBlurb.slice(settingsAt + settingsLabel.length)}
            </>
          ) : (
            settingsBlurb
          )}
        </p>
      </div>
    </div>
  );
}
