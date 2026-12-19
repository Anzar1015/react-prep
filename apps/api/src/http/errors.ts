import type { ApiError, ApiErrorCode } from '@reactprep/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';

type Issues = NonNullable<ApiError['error']['issues']>;

/** An error that is safe to show to the client, with its HTTP status. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly issues?: Issues;

  constructor(status: number, code: ApiErrorCode, message: string, issues?: Issues) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export const notFound: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, 'not_found', `No route for ${req.method} ${req.path}.`));
};

const DATABASE_DOWN = new Set([
  'MongoNetworkError',
  'MongoNotConnectedError',
  'MongoPoolClearedError',
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
]);

/** The database is unreachable: worth retrying, and not the client's fault. */
function databaseError(error: unknown): HttpError | null {
  if (!(error instanceof Error)) return null;
  const notConnected =
    error.name === 'MongooseError' && error.message.includes('buffering timed out');
  return notConnected || DATABASE_DOWN.has(error.name)
    ? new HttpError(503, 'unavailable', 'The database is unavailable. Try again shortly.')
    : null;
}

/** Errors from express.json(), which carry a `type`. */
function bodyParserError(error: unknown): HttpError | null {
  if (typeof error !== 'object' || error === null || !('type' in error)) return null;
  if (error.type === 'entity.parse.failed') {
    return new HttpError(400, 'bad_request', 'The request body is not valid JSON.');
  }
  if (error.type === 'entity.too.large') {
    return new HttpError(413, 'payload_too_large', 'The request body is too large.');
  }
  return null;
}

/**
 * Turns every error into the shared ApiError shape. Unexpected errors are
 * logged in full but reported to the client without details.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  const known =
    error instanceof HttpError ? error : (bodyParserError(error) ?? databaseError(error));
  const httpError = known ?? new HttpError(500, 'internal', 'Something went wrong.');

  // The request logger already records every response and its status; only
  // unexpected errors need their stack trace kept.
  if (!known) req.log.error({ err: error }, 'Unhandled error');

  const body: ApiError = {
    error: {
      code: httpError.code,
      message: httpError.message,
      ...(httpError.issues && { issues: httpError.issues }),
      requestId: String(req.id),
    },
  };
  res.status(httpError.status).json(body);
};
