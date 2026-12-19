import { z } from 'zod';

/** Every error the API returns has this shape, whatever went wrong. */
export const apiErrorCodes = [
  'bad_request',
  'validation_failed',
  'unauthorized',
  'forbidden',
  'not_found',
  'conflict',
  'payload_too_large',
  'rate_limited',
  'unavailable',
  'internal',
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(apiErrorCodes),
    message: z.string(),
    /** For validation errors: which fields were wrong, and why. */
    issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    /** Quote it when reporting a problem; it appears in the server logs. */
    requestId: z.string().optional(),
  }),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

/** GET /api/health: the process is up. */
export const healthSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
  uptimeSeconds: z.number(),
  timestamp: z.iso.datetime(),
});

export type Health = z.infer<typeof healthSchema>;

/** GET /api/health/ready: the process can serve requests, database included. */
export const readinessSchema = z.object({
  status: z.enum(['ready', 'unavailable']),
  checks: z.object({ database: z.enum(['up', 'down']) }),
});

export type Readiness = z.infer<typeof readinessSchema>;
