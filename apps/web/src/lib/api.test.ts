import { describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';

describe('api', () => {
  it('returns JSON, and nothing for 204', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ ok: 1 }))),
    );
    expect(await api('GET', '/api/x')).toEqual({ ok: 1 });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))),
    );
    expect(await api('POST', '/api/x')).toBeUndefined();
  });

  it('sends JSON bodies with the session cookie', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal('fetch', fetch);
    await api('PUT', '/api/x', { a: 1 });
    expect(fetch).toHaveBeenCalledWith('/api/x', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{"a":1}',
      keepalive: undefined,
    });
  });

  it('turns error bodies into ApiErrors', async () => {
    const body = {
      error: {
        code: 'validation_failed',
        message: 'Check the highlighted fields.',
        issues: [{ path: 'email', message: 'Enter a valid email address.' }],
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(body, { status: 400 }))),
    );
    const error = await api('POST', '/api/x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'validation_failed',
      retryable: false,
    });
    expect((error as ApiError).issues).toEqual(body.error.issues);
  });

  it('treats no server, or a page instead of the API, as unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(api('GET', '/api/x')).rejects.toMatchObject({
      status: 0,
      retryable: true,
    });

    const html = new Response('<!doctype html>', {
      headers: { 'Content-Type': 'text/html' },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(html)),
    );
    await expect(api('GET', '/api/x')).rejects.toMatchObject({ code: 'unavailable' });
  });
});
