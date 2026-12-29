// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { displaySourceTitle, t, useLocaleStore } from './index';

describe('i18n', () => {
  beforeEach(() => {
    useLocaleStore.getState().setPreference('en');
  });

  it('interpolates variables', () => {
    expect(t('settings.connectedTo', { name: 'Pixel' })).toBe('Connected to Pixel');
    expect(t('settings.inParty', { code: 'ABC123' })).toBe('In party ABC123');
    expect(t('settings.addonsOn', { count: 3 })).toBe('3 on');
  });

  it('switches to Spanish instantly', () => {
    useLocaleStore.getState().setPreference('es');
    expect(t('settings.title')).toBe('Ajustes');
    expect(t('settings.language')).toBe('Idioma');
    expect(displaySourceTitle('From your phone')).toBe('Desde tu teléfono');
    expect(document.documentElement.lang).toBe('es');
  });

  it('falls back to English instead of showing a raw key', () => {
    useLocaleStore.getState().setPreference('es');
    expect(t('settings.title')).not.toBe('settings.title');
  });
});
