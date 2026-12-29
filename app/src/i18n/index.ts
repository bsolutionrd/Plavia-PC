import { create } from 'zustand';
import { desktop } from '@/desktop';
import { en, type MessageKey, type MessageTree } from './en';
import { es } from './es';

export type LanguagePreference = 'system' | 'es' | 'en';
export type ResolvedLanguage = 'es' | 'en';
export type TranslateVars = Record<string, string | number>;

const LANGUAGE_KEY = 'bitchord:language';
const DICTS: Record<ResolvedLanguage, MessageTree> = { en, es };

function readPreference(): LanguagePreference {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'es' || saved === 'en' || saved === 'system') return saved;
  } catch {
    // Private mode or a non-DOM test: fall through to the default.
  }
  return 'system';
}

/** Electron locale when the desktop shell exposes it; otherwise the browser's. */
export function detectSystemLanguage(): ResolvedLanguage {
  const desktopLocale = typeof desktop?.getLocale === 'function' ? desktop.getLocale() : '';
  const raw = (desktopLocale || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase();
  return raw.startsWith('es') ? 'es' : 'en';
}

export function resolveLanguage(preference: LanguagePreference): ResolvedLanguage {
  return preference === 'system' ? detectSystemLanguage() : preference;
}

function lookup(tree: MessageTree, key: string): string | null {
  let current: unknown = tree;
  for (const part of key.split('.')) {
    if (!current || typeof current !== 'object' || !(part in current)) return null;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : null;
}

function interpolate(template: string, vars?: TranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

/**
 * Translate [key]. A missing Spanish string falls back to English; a missing
 * English string never shows the raw key.
 */
export function t(key: MessageKey, vars?: TranslateVars): string {
  const locale = useLocaleStore.getState().resolved;
  const fromLocale = lookup(DICTS[locale], key);
  const text = fromLocale ?? lookup(en, key) ?? '';
  return interpolate(text, vars);
}

function applyDocumentLanguage(locale: ResolvedLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
}

function notifyDesktop(locale: ResolvedLanguage): void {
  try {
    desktop?.setLanguage?.(locale);
  } catch {
    // An older shell may lack the IPC; the page still switches.
  }
}

interface LocaleState {
  preference: LanguagePreference;
  resolved: ResolvedLanguage;
  setPreference: (preference: LanguagePreference) => void;
  /** Re-read the system locale (tests, or when the OS language changes). */
  refresh: () => void;
}

function commit(preference: LanguagePreference): Pick<LocaleState, 'preference' | 'resolved'> {
  const resolved = resolveLanguage(preference);
  applyDocumentLanguage(resolved);
  notifyDesktop(resolved);
  return { preference, resolved };
}

export const useLocaleStore = create<LocaleState>((set, get) => ({
  preference: readPreference(),
  resolved: resolveLanguage(readPreference()),
  setPreference: (preference) => {
    try {
      localStorage.setItem(LANGUAGE_KEY, preference);
    } catch {
      // Still switch in memory.
    }
    set(commit(preference));
  },
  refresh: () => set(commit(get().preference)),
}));

/** Subscribe a component to the active language, then translate. */
export function useT(): typeof t {
  useLocaleStore((s) => s.resolved);
  return t;
}

export function useLanguagePreference(): LanguagePreference {
  return useLocaleStore((s) => s.preference);
}

export function useResolvedLanguage(): ResolvedLanguage {
  return useLocaleStore((s) => s.resolved);
}

/** Known in-app queue source titles stored in English, shown in the active language. */
export function displaySourceTitle(title: string): string {
  switch (title) {
    case 'Downloads':
      return t('downloads.title');
    case 'Recently Played':
      return t('nav.recentlyPlayed');
    case 'Listen Together':
      return t('settings.listenTogether');
    case 'Continue Listening':
      return t('queue.continueListening');
    case 'Debug':
      return t('debug.title');
    case 'Artists':
      return t('common.artists');
    case 'Albums':
      return t('common.albums');
    case 'Songs':
      return t('common.songs');
    case 'Made for You':
      return t('nav.madeForYou');
    case 'All Playlists':
      return t('nav.allPlaylists');
    default: {
      if (!title.startsWith('From ')) return title;
      const name = title.slice('From '.length);
      return t('connect.fromDevice', { name: name === 'your phone' ? t('connect.yourPhone') : name });
    }
  }
}

/** Call once at startup so `<html lang>` and the desktop tray match the saved choice. */
export function initI18n(): void {
  const { preference } = useLocaleStore.getState();
  const next = commit(preference);
  useLocaleStore.setState(next);
}

export type { MessageKey };
export { LANGUAGE_KEY };
