// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockOpenExternal, mockDesktop } = vi.hoisted(() => {
  const openExternal = vi.fn();
  const desktop = {
    platform: 'win32',
    openExternal: (...args: unknown[]) => openExternal(...args),
  };
  return { mockOpenExternal: openExternal, mockDesktop: desktop };
});

vi.mock('@/desktop', () => ({
  desktop: mockDesktop,
}));

vi.mock('@/shell/softwareUpdate', () => ({
  useSoftwareUpdate: () => ({ currentVersion: '1.11.0' }),
}));

vi.mock('@/addons/store', () => ({
  ensureAddonsLoaded: vi.fn().mockResolvedValue(undefined),
  useAddons: (selector: (s: { sources: unknown[]; loaded: boolean }) => unknown) =>
    selector({ sources: [], loaded: true }),
}));

vi.mock('@/party/useParty', () => ({
  useParty: () => ({ code: null }),
}));

import SettingsPage from './SettingsPage';
import { useLocaleStore } from '@/i18n';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  mockOpenExternal.mockClear();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe('SettingsPage colophon', () => {
  it('renders Plavia Desktop with its version in the footer, and hides it during search', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });

    const footer = host.querySelector('footer');
    expect(footer).not.toBeNull();
    expect(footer!.textContent).toContain('Plavia Desktop v1.11.0');
    expect(footer!.textContent).toContain('GitHub');
    expect(footer!.textContent).toContain('Developer');
    expect(footer!.textContent).toContain('Sponsors');
    expect(footer!.textContent).toContain('Website');
    expect(footer!.textContent).toContain('~YouTube Music & Listen Together Backend');

    const githubLink = Array.from(footer!.querySelectorAll('a')).find((a) => a.textContent === 'GitHub')!;
    act(() => githubLink.click());
    expect(mockOpenExternal).toHaveBeenCalledWith('https://github.com/bsolutionrd/Plavia-PC');

    const sponsorsLink = Array.from(footer!.querySelectorAll('a')).find((a) => a.textContent === 'Sponsors')!;
    act(() => sponsorsLink.click());
    expect(mockOpenExternal).toHaveBeenCalledWith('https://github.com/sponsors/bsolutionrd');

    const devLink = Array.from(footer!.querySelectorAll('a')).find((a) => a.textContent === 'Developer')!;
    act(() => devLink.click());
    expect(mockOpenExternal).toHaveBeenCalledWith('https://github.com/bsolutionrd/Plavia-PC/graphs/contributors');

    const input = host.querySelector('input[aria-label="Search settings"]') as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, 'downloads');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector('footer')).toBeNull();
  });

  it('shows Ajustes and Idioma after switching to Spanish', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    act(() => {
      useLocaleStore.getState().setPreference('es');
      root.render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });
    expect(host.textContent).toContain('Ajustes');
    expect(host.textContent).toContain('Idioma');
  });
});
