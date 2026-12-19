import type { ApiError as ApiErrorBody } from '@reactprep/shared';

export const OFFLINE_MESSAGE =
  'Can’t reach ReactPrep’s server. Check your connection and try again.';

/** A failed API call. `status` is 0 when the server couldn't be reached at all. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: { path: string; message: string }[];

  constructor(
    status: number,
    code: string,
    message: string,
    issues: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }

  /** Worth trying again later, as opposed to a request that will always fail. */
  get retryable() {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'object' &&
    value.error !== null &&
    'message' in value.error
  );
}

interface RequestOptions {
  /** Lets the request finish after the page closes. Bodies must stay under 64 kB. */
  keepalive?: boolean;
}

/**
 * Calls the API on this site's own origin (/api is forwarded to it), so the
 * session cookie goes along and there's no CORS.
 */
export async function api<T = void>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  { keepalive }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive,
    });
  } catch {
    throw new ApiError(0, 'unavailable', OFFLINE_MESSAGE);
  }

  if (response.status === 204) return undefined as T;
  if (response.ok && isJson(response)) return (await response.json()) as T;
  throw await responseError(response);
}

const isJson = (response: Response) =>
  response.headers.get('content-type')?.includes('application/json') ?? false;

/** The ApiError for a response that isn't the expected answer. */
export async function responseError(response: Response): Promise<ApiError> {
  // A static host with no API answers /api with the app's HTML, or a proxy error page.
  if (!isJson(response)) {
    return new ApiError(
      response.ok ? 0 : response.status,
      'unavailable',
      OFFLINE_MESSAGE,
    );
  }
  const data: unknown = await response.json().catch(() => null);
  if (isErrorBody(data)) {
    const { code, message, issues } = data.error;
    return new ApiError(response.status, code, message, issues);
  }
  return new ApiError(response.status, 'internal', 'Something went wrong.');
}
