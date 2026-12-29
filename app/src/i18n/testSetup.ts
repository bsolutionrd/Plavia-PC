import { beforeEach } from 'vitest';
import { useLocaleStore } from './index';

/** Existing UI tests look for English copy; pin that unless a test switches. */
beforeEach(() => {
  try {
    useLocaleStore.getState().setPreference('en');
  } catch {
    // Node tests without localStorage still get the in-memory switch when the store can run.
  }
});
