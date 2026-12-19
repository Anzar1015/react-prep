import { vi } from 'vitest';

type Handler = (body: unknown) => unknown;

/**
 * Stands in for the API: `routes` maps "METHOD /path" to a handler whose
 * return value is sent as JSON (undefined: 204; a Response: sent as is).
 * Unknown routes answer 404. Every call is recorded.
 */
export function fakeApi(routes: Record<string, Handler> = {}) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const fetch = vi.fn((input: string | URL | Request, init: RequestInit = {}) => {
    const method = init.method ?? 'GET';
    const path = String(input);
    const body: unknown =
      typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body });
    const handler = routes[`${method} ${path}`];
    if (!handler) {
      return Promise.resolve(
        Response.json(
          { error: { code: 'not_found', message: `No route for ${method} ${path}.` } },
          { status: 404 },
        ),
      );
    }
    try {
      const result = handler(body);
      if (result instanceof Response) return Promise.resolve(result);
      return Promise.resolve(
        result === undefined
          ? new Response(null, { status: 204 })
          : Response.json(result),
      );
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  vi.stubGlobal('fetch', fetch);
  return { fetch, calls, routes };
}

export const testUser = {
  id: 'u1',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  hasPassword: true,
  google: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};
