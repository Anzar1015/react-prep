import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DRAFTS_STORAGE_KEY, useDraftStore } from './drafts';

beforeEach(() => {
  useDraftStore.setState({ drafts: {}, storage: {}, updatedAt: {} });
});

describe('drafts', () => {
  it('records when each exercise last changed', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    useDraftStore.getState().setDraft('use-state', 'code');
    useDraftStore.getState().setStorage('use-ref', { a: '1' });
    expect(useDraftStore.getState().updatedAt).toEqual({
      'use-state': 1234,
      'use-ref': 1234,
    });
  });

  it('loads drafts saved before timestamps existed', async () => {
    localStorage.setItem(
      DRAFTS_STORAGE_KEY,
      JSON.stringify({
        state: { drafts: { 'use-state': 'old' }, storage: {} },
        version: 1,
      }),
    );
    await useDraftStore.persist.rehydrate();
    expect(useDraftStore.getState()).toMatchObject({
      drafts: { 'use-state': 'old' },
      updatedAt: {},
    });
  });
});
