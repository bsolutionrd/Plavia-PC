import { fallbackExclusiveCapabilities } from '@/desktop';
import { t, type MessageKey } from '@/i18n';

const EXCLUSIVE_REASONS: Record<string, MessageKey> = {
  'No active Windows audio output devices found': 'pipeline.reasonNoDevices',
  'Selected external DAC / audio device is disconnected': 'pipeline.reasonDisconnected',
  'Bit-Perfect output is not available on Bluetooth devices': 'pipeline.reasonBluetooth',
  'Bit-Perfect output is not available on built-in speakers': 'pipeline.reasonBuiltIn',
  'No external speaker or USB DAC connected': 'pipeline.reasonNoExternal',
  'Target audio output unavailable': 'pipeline.reasonUnavailable',
};

function translateExclusiveReason(reason: string): string {
  const key = EXCLUSIVE_REASONS[reason];
  return key ? t(key) : reason;
}
import { qualityOf } from '@/shell/quality';
import type { AudioPipelineRuntime, NowPlaying } from '@/state/player';

export interface PipelineRow {
  label: string;
  value: string;
  accent?: 'good' | 'muted';
}

export type PipelineStageId = 'track' | 'decoder' | 'resampler' | 'dsp' | 'output';

export interface PipelineStage {
  id: PipelineStageId;
  title: string;
  rows: PipelineRow[];
}

export interface AudioPipelineModel {
  subtitle: string;
  stages: PipelineStage[];
}

export interface AudioPipelineInput {
  nowPlaying: Pick<NowPlaying, 'title' | 'stream' | 'format' | 'loudnessDb'> | null;
  upgrading: boolean;
  runtime: AudioPipelineRuntime;
  volume: number;
  muted: boolean;
  crossfadeSec: number;
  automix: boolean;
  automixBars: number;
  mixing: boolean;
  outputDeviceLabel: string | null;
  platform: string | null;
  isDesktop: boolean;
}

const LOSSLESS_CODECS = new Set(['FLAC', 'ALAC', 'WAV', 'PCM', 'AIFF', 'DSD', 'MLP', 'TRUEHD']);

export function formatSampleRate(hz: number | null | undefined): string {
  if (!hz || !Number.isFinite(hz) || hz <= 0) return '—';
  const khz = hz / 1000;
  return Number.isInteger(khz) ? `${khz}.0 kHz` : `${khz.toFixed(1)} kHz`;
}

export function formatChannels(channels: number | null | undefined): string {
  if (!channels || !Number.isFinite(channels) || channels <= 0) return '—';
  if (channels === 1) return t('pipeline.mono');
  if (channels === 2) return t('pipeline.stereo');
  return t('pipeline.surround', { count: channels });
}

function isLosslessCodec(codec: string | null | undefined, bitDepth: number | null | undefined): boolean {
  if (typeof bitDepth === 'number' && bitDepth > 0) return true;
  if (!codec) return false;
  return LOSSLESS_CODECS.has(codec.trim().toUpperCase());
}

function transportLabel(isDesktop: boolean, platform: string | null): string {
  if (!isDesktop) return t('pipeline.browserAudio');
  switch (platform) {
    case 'win32':
      return 'Electron · Windows';
    case 'darwin':
      return 'Electron · macOS';
    case 'linux':
      return 'Electron · Linux';
    default:
      return platform ? `Electron · ${platform}` : t('pipeline.electronDesktop');
  }
}

function qualitySubtitle(input: AudioPipelineInput): string {
  const { nowPlaying, upgrading } = input;
  const stream = nowPlaying?.stream ?? null;
  if (upgrading && !stream) return t('pipeline.upgrading');
  if (!stream) return t('pipeline.signalPath');

  const tier = qualityOf(stream, upgrading);
  const tierName =
    tier === 'upgrading'
      ? t('pipeline.upgradingQuality')
      : tier === 'dolby'
        ? 'Dolby Atmos'
        : tier === 'hi-res'
          ? t('pipeline.hiRes')
          : tier === 'lossless'
            ? t('pipeline.lossless')
            : tier === 'high'
              ? t('pipeline.highQuality')
              : (stream.codec ?? t('pipeline.audio'));

  const details: string[] = [];
  if (stream.bitDepth) details.push(t('pipeline.bit', { count: stream.bitDepth }));
  else if (stream.codec && tierName !== stream.codec) details.push(stream.codec);
  if (stream.sampleRateHz) details.push(formatSampleRate(stream.sampleRateHz));

  return details.length > 0 ? `${tierName} · ${details.join(' · ')}` : tierName;
}

function bitExactVerdict(input: AudioPipelineInput): string {
  const { nowPlaying, runtime, volume, muted, mixing, platform } = input;
  const stream = nowPlaying?.stream ?? null;
  if (!stream) return '—';
  const ext = runtime.exclusive;
  if (ext?.active) {
    const caps = fallbackExclusiveCapabilities(platform);
    if (!isLosslessCodec(stream.codec, stream.bitDepth)) {
      return t('pipeline.passThroughLossy', { codec: stream.codec ?? t('pipeline.sourceWord'), backend: caps.backendLabel });
    }
    return t('pipeline.yesBackend', { backend: caps.backendLabel, bits: ext.outputBitDepth, rate: formatSampleRate(ext.outputSampleRateHz) });
  }
  if (!isLosslessCodec(stream.codec, stream.bitDepth)) {
    return t('pipeline.noLossy');
  }
  if (muted) return t('pipeline.noMuted');
  const volumePct = Math.round(Math.min(1, Math.max(0, volume)) * 100);
  if (volumePct < 100) return t('pipeline.noVolume', { pct: volumePct });
  if (mixing || runtime.deckGain < 0.999) return t('pipeline.noMix');
  if (runtime.playbackRate != null && Math.abs(runtime.playbackRate - 1) > 0.001) {
    return t('pipeline.noRate');
  }
  if (runtime.exclusiveFallbackReason) {
    return t('pipeline.noReason', { reason: translateExclusiveReason(runtime.exclusiveFallbackReason) });
  }
  if (
    runtime.outputSampleRateHz != null &&
    stream.sampleRateHz != null &&
    runtime.outputSampleRateHz !== stream.sampleRateHz
  ) {
    return t('pipeline.noResampled', { from: formatSampleRate(stream.sampleRateHz), to: formatSampleRate(runtime.outputSampleRateHz) });
  }
  return runtime.webAudioActive ? t('pipeline.noChromium') : t('pipeline.noShared');
}

export function buildAudioPipeline(input: AudioPipelineInput): AudioPipelineModel {
  const { nowPlaying, runtime, volume, muted, crossfadeSec, automix, automixBars, mixing } = input;
  const stream = nowPlaying?.stream ?? null;
  const lossless = isLosslessCodec(stream?.codec, stream?.bitDepth);
  const ext = runtime.exclusive?.active ? runtime.exclusive : null;
  const caps = fallbackExclusiveCapabilities(input.platform);

  const sourceValue = !stream
    ? '—'
    : stream.mode === 'local'
      ? t('pipeline.localStorage')
      : stream.mode === 'addon'
        ? stream.client
        : `YouTube (${stream.client})`;

  const formatValue = !stream
    ? '—'
    : stream.codec && stream.itag
      ? `${stream.codec} (itag ${stream.itag})`
      : (stream.codec ?? nowPlaying?.format ?? '—');

  const bitDepthValue = lossless && stream?.bitDepth ? t('pipeline.bit', { count: stream.bitDepth }) : '—';
  const sampleRateValue = formatSampleRate(stream?.sampleRateHz);
  const bitrateValue = stream?.bitrateKbps ? `${stream.bitrateKbps} kbps` : '—';
  const pcmRateValue =
    stream?.sampleRateHz && stream?.bitDepth && stream?.channels
      ? `${Math.round((stream.sampleRateHz * stream.bitDepth * stream.channels) / 1000)} kbps`
      : '—';
  const channelsValue = formatChannels(stream?.channels);

  const decoderValue = !stream
    ? '—'
    : ext
      ? caps.decoderLabel
      : stream.mode === 'SABR'
        ? 'Shaka SABR / Chromium'
        : stream.mode === 'direct'
          ? 'Shaka DASH / Chromium'
          : 'Chromium Media Engine';
  const decoderOutValue = !stream
    ? '—'
    : ext
      ? t('pipeline.integerPcm', { count: ext.outputBitDepth })
      : runtime.webAudioActive
        ? 'Float32 PCM'
        : 'System PCM';

  const inRate = formatSampleRate(ext ? ext.sourceSampleRateHz : stream?.sampleRateHz);
  const outRate = ext
    ? formatSampleRate(ext.outputSampleRateHz)
    : runtime.outputSampleRateHz
      ? formatSampleRate(runtime.outputSampleRateHz)
      : stream
        ? t('pipeline.system')
        : '—';
  const ioRateValue = !stream ? '—' : `${inRate} → ${outRate}`;
  const bothRatesKnown = Boolean((ext ? ext.sourceSampleRateHz : stream?.sampleRateHz) && runtime.outputSampleRateHz);
  const ratesMatch = ext
    ? ext.sourceSampleRateHz === ext.outputSampleRateHz
    : bothRatesKnown && stream!.sampleRateHz === runtime.outputSampleRateHz;
  const resamplerType = !stream
    ? '—'
    : ext
      ? t('pipeline.noneHardware')
      : !runtime.webAudioActive
        ? t('pipeline.osMixer')
        : ratesMatch
          ? t('pipeline.nonePassthrough')
          : 'Web Audio SRC';
  const resamplerQuality = !stream || !bothRatesKnown
    ? '—'
    : ext
      ? t('pipeline.bitExactPass')
      : ratesMatch
        ? t('pipeline.passthrough')
        : t('pipeline.resampled');

  const dspFormat = !stream
    ? '—'
    : ext
      ? `${ext.outputBitDepth}-bit in ${ext.outputContainerBits}-bit Integer`
      : runtime.webAudioActive
        ? 'Float32 PCM'
        : t('pipeline.systemMixer');
  const loudnessValue = ext
    ? t('pipeline.bypassedUnity')
    : nowPlaying?.loudnessDb != null
      ? t('pipeline.sourceLoudness', { db: `${nowPlaying.loudnessDb >= 0 ? '+' : ''}${nowPlaying.loudnessDb.toFixed(1)}` })
      : t('pipeline.flat');
  const blendValue = ext
    ? t('pipeline.bypassedExclusive')
    : mixing
      ? t('pipeline.automixLoop')
      : runtime.deckGain < 0.999
        ? t('pipeline.crossfadeActive')
        : automix
          ? t('pipeline.automixBars', { count: automixBars })
          : crossfadeSec > 0
            ? t('pipeline.crossfadeSec', { count: crossfadeSec })
            : t('pipeline.bypassed');
  const gainValue = ext
    ? muted
      ? t('pipeline.mutedHardware')
      : t('pipeline.bypassedUnity100')
    : muted
      ? t('pipeline.mutedZero')
      : `${Math.round(Math.min(1, Math.max(0, volume)) * 100)}%`;
  const latencyTotalMs = ext
    ? Math.round(ext.latencyMs)
    : runtime.outputLatencyMs != null || runtime.baseLatencyMs != null
      ? (runtime.outputLatencyMs ?? 0) + (runtime.baseLatencyMs ?? 0)
      : null;
  const latencyValue = ext
    ? t('pipeline.frames', { ms: ext.latencyMs.toFixed(1), frames: ext.bufferFrames })
    : latencyTotalMs != null
      ? `${latencyTotalMs} ms`
      : runtime.bufferedAheadSec != null
        ? t('pipeline.buffered', { sec: runtime.bufferedAheadSec.toFixed(1) })
        : '—';
  const outputApi = ext ? caps.backendLabel : runtime.webAudioActive ? 'Web Audio API' : 'HTMLAudioElement';
  const bitExactGood = Boolean(ext && isLosslessCodec(stream?.codec, stream?.bitDepth));

  const outputRateParts = [
    runtime.outputSampleRateHz ? formatSampleRate(runtime.outputSampleRateHz) : null,
    stream?.channels ? formatChannels(stream.channels) : null,
  ].filter(Boolean);

  return {
    subtitle: qualitySubtitle(input),
    stages: [
      {
        id: 'track',
        title: t('pipeline.track'),
        rows: [
          { label: t('pipeline.source'), value: sourceValue },
          { label: t('pipeline.format'), value: formatValue },
          { label: t('pipeline.bitDepth'), value: bitDepthValue },
          { label: t('pipeline.sampleRate'), value: sampleRateValue },
          { label: t('pipeline.bitrate'), value: bitrateValue },
          { label: t('pipeline.pcmRate'), value: pcmRateValue },
          { label: t('pipeline.channels'), value: channelsValue },
        ],
      },
      {
        id: 'decoder',
        title: t('pipeline.decoder'),
        rows: [
          { label: t('pipeline.decoder'), value: decoderValue },
          { label: t('pipeline.outputLabel'), value: decoderOutValue },
        ],
      },
      {
        id: 'resampler',
        title: t('pipeline.resampler'),
        rows: [
          { label: t('pipeline.ioRate'), value: ioRateValue },
          { label: t('pipeline.type'), value: resamplerType },
          { label: t('pipeline.quality'), value: resamplerQuality, accent: ratesMatch ? 'good' : undefined },
        ],
      },
      {
        id: 'dsp',
        title: t('pipeline.dsp'),
        rows: [
          { label: t('pipeline.format'), value: dspFormat },
          { label: t('pipeline.sampleRate'), value: runtime.outputSampleRateHz ? formatSampleRate(runtime.outputSampleRateHz) : '—' },
          { label: t('pipeline.loudness'), value: loudnessValue },
          { label: t('pipeline.blend'), value: blendValue },
          { label: t('pipeline.gain'), value: gainValue },
          { label: t('pipeline.latency'), value: latencyValue },
          { label: t('pipeline.outputApi'), value: outputApi },
          { label: t('pipeline.bitExact'), value: bitExactVerdict(input), accent: bitExactGood ? 'good' : 'muted' },
        ],
      },
      {
        id: 'output',
        title: t('pipeline.output'),
        rows: [
          { label: t('pipeline.device'), value: ext?.deviceName || input.outputDeviceLabel || t('stats.systemDefault') },
          {
            label: t('pipeline.transport'),
            value: ext ? `${caps.osName} ${caps.backendLabel} · ${t('pipeline.directHardware')}` : transportLabel(input.isDesktop, input.platform),
          },
          {
            label: t('pipeline.mixerOut'),
            value: ext
              ? t('pipeline.bypassedOut', { bits: ext.outputBitDepth, rate: formatSampleRate(ext.outputSampleRateHz) })
              : outputRateParts.length > 0
                ? outputRateParts.join(' · ')
                : t('stats.systemDefault'),
            accent: ext ? 'good' : undefined,
          },
        ],
      },
    ],
  };
}

/** Smooth cosine stage glow matching Android's AudioPipelineDialog pulse activation. */
export function calculateStageActivation(
  nodeCenterY: number,
  firstCenterY: number,
  lastCenterY: number,
  progress: number,
  pulseAlpha: number,
): number {
  if (pulseAlpha <= 0 || lastCenterY <= firstCenterY) return 0;
  let headY = -1;
  let strength = 0;
  if (progress <= 0.85) {
    const s = progress / 0.85;
    headY = firstCenterY + (lastCenterY - firstCenterY) * s;
    strength = 1;
  } else if (progress <= 0.95) {
    headY = lastCenterY;
    strength = 1 - (progress - 0.85) / 0.1;
  }
  if (headY < 0 || strength <= 0) return 0;

  const interactionRadius = 24;
  const dist = Math.abs(nodeCenterY - headY);
  const p = Math.max(0, Math.min(1, 1 - dist / interactionRadius));
  const bell = 0.5 - 0.5 * Math.cos(p * Math.PI);
  return bell * pulseAlpha * strength;
}
