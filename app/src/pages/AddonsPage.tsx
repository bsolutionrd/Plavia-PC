import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Dialog, DialogButton, dialogField } from '@/components/Dialog';
import { toast } from '@/state/toast';
import { PageHeader } from '@/components/PageHeader';
import { Select } from '@/components/Select';
import { config } from '@/config';
import { t, useT } from '@/i18n';
import { useParty } from '@/party/listenTogether';
import {
  addonName,
  addonsEditor,
  checkHealth,
  DEFAULT_LENGTH_SLACK_SEC,
  duplicateOf,
  ensureAddonsLoaded,
  identifyAddon,
  MAX_LENGTH_SLACK_SEC,
  MIN_LENGTH_SLACK_SEC,
  useAddons,
  type AddonConfig,
  type AddonHealth,
} from '@/addons/store';
import { Toggle } from './IntegrationSettings';
import { settingsUi } from './settingsStyles';

/** The phone's "Track length tolerance" slider, as a menu: 0 to 10 seconds. */
function slackChoices(): { value: number; label: string }[] {
  return Array.from({ length: MAX_LENGTH_SLACK_SEC - MIN_LENGTH_SLACK_SEC + 1 }, (_, i) => {
    const sec = MIN_LENGTH_SLACK_SEC + i;
    const suffix = sec === DEFAULT_LENGTH_SLACK_SEC ? t('common.defaultSuffix') : '';
    return { value: sec, label: `${t('addons.slackSeconds', { count: sec })}${suffix}` };
  });
}

/** Addons (the phone's Sources screen, for addons): add, test, order, switch off, pick a quality. */
export default function AddonsPage() {
  const translate = useT();
  const loaded = useAddons((s) => s.loaded);
  const sources = useAddons((s) => s.sources);
  const playFromAddons = useAddons((s) => s.playFromAddons);
  const setPlayFromAddons = useAddons((s) => s.setPlayFromAddons);
  const directSourceStream = useAddons((s) => s.directSourceStream);
  const setDirectSourceStream = useAddons((s) => s.setDirectSourceStream);
  const lengthSlackSec = useAddons((s) => s.lengthSlackSec);
  const setLengthSlackSec = useAddons((s) => s.setLengthSlackSec);
  const inParty = useParty((s) => !!s.code);
  useEffect(() => void ensureAddonsLoaded(), []);

  if (!config.desktop) {
    return (
      <div className={settingsUi.centered}>
        <PageHeader title={translate('addons.title')} back fallback="/settings" />
        <p className={`${settingsUi.footer} mt-5`}>{translate('addons.desktopOnly')}</p>
      </div>
    );
  }

  return (
    <div className={settingsUi.centered}>
      <PageHeader title={translate('addons.title')} back fallback="/settings" />
      <div className={settingsUi.body}>
        <section className={settingsUi.group}>
          <Toggle
            label={translate('addons.playFrom')}
            detail={translate('addons.playFromDetail')}
            checked={playFromAddons}
            onChange={setPlayFromAddons}
          />
          {/* Off for the length of a party, as on the phone: a sync must never wait on an addon. */}
          <Toggle
            label={translate('addons.direct')}
            detail={inParty ? translate('addons.directParty') : translate('addons.directDetail')}
            checked={directSourceStream && !inParty}
            onChange={setDirectSourceStream}
            disabled={inParty}
          />
          <div className={settingsUi.integrationPlain}>
            <span className={settingsUi.integrationName}>{translate('addons.lengthTolerance')}</span>
            <Select<number>
              value={lengthSlackSec}
              options={slackChoices()}
              onChange={setLengthSlackSec}
              label={translate('addons.lengthTolerance')}
            />
          </div>
        </section>
        <p className={settingsUi.footer}>{translate('addons.lengthFooter', { count: DEFAULT_LENGTH_SLACK_SEC })}</p>

        <h2 className={settingsUi.sectionHeader}>{translate('addons.yourAddons')}</h2>
        <section className={settingsUi.group}>
          {loaded && sources.map((source, i) => <AddonRow key={source.id} source={source} first={i === 0} last={i === sources.length - 1} />)}
          <AddAddon />
        </section>
        <p className={settingsUi.footer}>{translate('addons.yourAddonsFooter')}</p>
      </div>
    </div>
  );
}

function healthLine(health: AddonHealth | undefined, pending: boolean): { text: string; tone: string } {
  if (pending || !health) return { text: t('common.checking'), tone: 'text-secondary' };
  if (health.kind === 'ok') return { text: health.detail ? t('addons.workingDetail', { detail: health.detail }) : t('addons.working'), tone: 'text-secondary' };
  if (health.kind === 'rejected') return { text: health.reason, tone: 'text-red' };
  return { text: t('addons.notAnswering', { reason: health.reason }), tone: 'text-secondary' };
}

function AddonRow({ source, first, last }: { source: AddonConfig; first: boolean; last: boolean }) {
  const translate = useT();
  const [confirming, setConfirming] = useState(false);
  const health = useQuery({
    queryKey: ['addons', 'health', source.id, source.baseUrl, source.pickedQuality],
    queryFn: () => checkHealth(source),
    staleTime: 60_000,
    enabled: source.enabled,
  });
  const line = source.enabled ? healthLine(health.data, health.isFetching) : { text: translate('common.off'), tone: 'text-secondary' };
  const dot = !source.enabled ? 'bg-tertiary' : health.data?.kind === 'ok' ? 'bg-green' : health.data?.kind === 'rejected' ? 'bg-red' : 'bg-tertiary';
  let host = '';
  try {
    host = new URL(source.baseUrl).host;
  } catch {
    host = source.baseUrl;
  }

  return (
    <div className={`${settingsUi.row} flex-wrap gap-y-2`}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={`mt-[7px] size-2 flex-none rounded-full ${dot}`} aria-hidden />
        <div className={`${settingsUi.rowText} min-w-0`}>
          <span className="truncate">{addonName(source)}</span>
          <span className={`${settingsUi.rowDetail} truncate`}>{host}</span>
          <span className={`${settingsUi.rowDetail} ${line.tone}`}>{line.text}</span>
          {source.bitchordAuth === true && <span className={settingsUi.rowDetail}>{translate('addons.asksVerification')}</span>}
        </div>
      </div>
      <div className="flex flex-none items-center gap-1.5">
        {source.qualityOptions.length > 1 && (
          <Select<string>
            label={translate('addons.qualityFor', { name: addonName(source) })}
            value={source.pickedQuality ?? source.qualityOptions[0]!.value}
            options={source.qualityOptions.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(value) => addonsEditor.setPickedQuality(source.id, value === source.qualityOptions[0]!.value ? null : value)}
          />
        )}
        <button className={iconButton} disabled={first} onClick={() => addonsEditor.move(source.id, -1)} aria-label={translate('addons.askEarlier')}>
          <ChevronUp size={16} />
        </button>
        <button className={iconButton} disabled={last} onClick={() => addonsEditor.move(source.id, 1)} aria-label={translate('addons.askLater')}>
          <ChevronDown size={16} />
        </button>
        <button className={iconButton} onClick={() => setConfirming(true)} aria-label={translate('common.removeNamed', { name: addonName(source) })}>
          <Trash2 size={15} />
        </button>
        <input
          type="checkbox"
          className={settingsUi.switch}
          checked={source.enabled}
          onChange={(e) => addonsEditor.setEnabled(source.id, e.currentTarget.checked)}
          aria-label={translate('common.useNamed', { name: addonName(source) })}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title={translate('addons.removeConfirm', { name: addonName(source) })}
          confirmLabel={translate('common.remove')}
          onConfirm={() => {
            setConfirming(false);
            addonsEditor.remove(source.id);
          }}
          onCancel={() => setConfirming(false)}
        >
          {translate('addons.removeDetail')}
        </ConfirmDialog>
      )}
    </div>
  );
}

const iconButton = 'grid size-7 place-items-center rounded-full text-secondary hover:bg-quaternary disabled:opacity-30 disabled:hover:bg-transparent';

/** The phone's "Add an addon" row: a popup asks for the URL and identifies the addon before saving it. */
function AddAddon() {
  const translate = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`${settingsUi.row} w-full cursor-pointer gap-3 text-start`} onClick={() => setOpen(true)}>
        <span className="grid size-7 flex-none place-items-center rounded-full bg-key-bg text-white" aria-hidden="true">
          <Plus size={16} strokeWidth={2.4} />
        </span>
        <span className={settingsUi.rowText}>
          <span className="text-key">{translate('addons.addAddon')}</span>
          <span className={settingsUi.rowDetail}>{translate('addons.addHint')}</span>
        </span>
      </button>
      {open && <AddAddonDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AddAddonDialog({ onClose }: { onClose: () => void }) {
  const translate = useT();
  const [url, setUrl] = useState('');
  const add = useMutation({
    mutationFn: async (raw: string) => {
      const duplicate = duplicateOf(raw);
      if (duplicate) throw new Error(t('addons.alreadyUses', { name: addonName(duplicate) }));
      return identifyAddon(raw);
    },
    onSuccess: (source) => {
      addonsEditor.add(source);
      toast(t('addons.added', { name: addonName(source) }));
      onClose();
    },
  });
  const submit = () => {
    if (url.trim() && !add.isPending) add.mutate(url.trim());
  };
  return (
    <Dialog
      title={translate('addons.addAddon')}
      description={translate('addons.addDialog')}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <DialogButton onClick={onClose}>{translate('common.cancel')}</DialogButton>
          <DialogButton tone="primary" type="submit" disabled={!url.trim() || add.isPending}>
            {add.isPending ? translate('common.checking') : translate('common.add')}
          </DialogButton>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <input
          className={dialogField}
          type="url"
          placeholder="https://addon.example.com"
          value={url}
          spellCheck={false}
          autoComplete="off"
          autoFocus
          onChange={(e) => {
            setUrl(e.currentTarget.value);
            add.reset();
          }}
          aria-label={translate('addons.addonUrl')}
          aria-invalid={!!add.error}
        />
        {add.error && <span className="type-callout text-red">{add.error.message}</span>}
      </div>
    </Dialog>
  );
}
