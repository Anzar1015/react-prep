/**
 * A pretend server for lessons about loading data. The sandbox has no
 * network access, so fetch() is answered here for paths under /api/.
 *
 *   GET /api/users          → User[] after 150 ms
 *   GET /api/users/:id      → User, or 404
 *   GET /api/search?q=text  → { query, results: string[] }. Shorter queries
 *                             answer more slowly, so fast typing can make
 *                             answers arrive out of order.
 */

const users = [
  { id: 1, name: 'Ana Silva', email: 'ana@example.com', city: 'Lisbon' },
  { id: 2, name: 'Ben Okafor', email: 'ben@example.com', city: 'Lagos' },
  { id: 3, name: 'Chen Wei', email: 'chen@example.com', city: 'Taipei' },
  { id: 4, name: 'Dara Murphy', email: 'dara@example.com', city: 'Dublin' },
];

const cities = [
  'Amsterdam',
  'Athens',
  'Barcelona',
  'Berlin',
  'Bern',
  'Bratislava',
  'Brussels',
  'Bucharest',
  'Budapest',
  'Copenhagen',
  'Dublin',
  'Helsinki',
  'Lisbon',
  'London',
  'Madrid',
  'Milan',
  'Oslo',
  'Paris',
  'Prague',
  'Riga',
  'Rome',
  'Sofia',
  'Stockholm',
  'Tallinn',
  'Vienna',
  'Vilnius',
  'Warsaw',
  'Zagreb',
];

const realSetTimeout = window.setTimeout.bind(window);
const requests: string[] = [];
const failures = new Set<string>();

function wait(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      reject(new DOMException('The request was aborted.', 'AbortError'));
    };
    if (signal?.aborted) {
      abort();
      return;
    }
    const timer = realSetTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      abort();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function respond(url: URL, signal?: AbortSignal | null): Promise<Response> {
  const path = url.pathname.replace(/\/+$/, '');

  if (failures.has(path)) {
    await wait(100, signal);
    return json({ error: 'Server error' }, 500);
  }
  if (path === '/api/users') {
    await wait(150, signal);
    return json(users);
  }
  const userMatch = /^\/api\/users\/(\d+)$/.exec(path);
  if (userMatch) {
    await wait(150, signal);
    const user = users.find(({ id }) => id === Number(userMatch[1]));
    return user ? json(user) : json({ error: 'Not found' }, 404);
  }
  if (path === '/api/search') {
    const query = (url.searchParams.get('q') ?? '').trim();
    await wait(query ? 100 + Math.round(400 / query.length) : 100, signal);
    const results = query
      ? cities.filter((city) => city.toLowerCase().includes(query.toLowerCase()))
      : [];
    return json({ query, results });
  }
  await wait(50, signal);
  return json({ error: `No such endpoint: ${path}` }, 404);
}

export function installMockApi() {
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = input instanceof Request ? input.url : String(input);
    const url = new URL(raw, 'http://sandbox.local');
    if (url.host !== 'sandbox.local' || !url.pathname.startsWith('/api/')) {
      throw new TypeError(
        `The preview can't reach ${raw}. Use the /api/ addresses from the lesson.`,
      );
    }
    requests.push(url.pathname + url.search);
    return respond(url, init?.signal ?? (input instanceof Request ? input.signal : null));
  };
}

export const mockApi = {
  /** Paths requested so far, such as "/api/users/1". */
  requests: () => [...requests],
  /** Makes every request to this path answer with a 500 error, until restored. */
  failRequests: (path: string) => {
    failures.add(path.replace(/\/+$/, ''));
  },
  restoreRequests: () => {
    failures.clear();
  },
  reset: () => {
    requests.length = 0;
    failures.clear();
  },
};
