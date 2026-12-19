import { z } from 'zod';

const logLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  MONGODB_URI: z
    .string({ error: 'is required' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  /** Comma-separated origins allowed to call the API from a browser. Empty: same origin only. */
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  LOG_LEVEL: z.enum(logLevels).default('info'),
  /** How many proxies sit in front of the API, so client IPs are read correctly. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
  /** Reported by the health check, such as a git commit. */
  APP_VERSION: z.string().default('dev'),
});

export type Env = z.infer<typeof envSchema>;

export const LOCAL_MONGODB_URI = 'mongodb://localhost:27017/reactprep';

/** Reads and checks the configuration once, at startup, and fails loudly if it's wrong. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  // In development a local database is the obvious guess; production must say.
  const withDefaults =
    source.NODE_ENV === 'production' || source.MONGODB_URI
      ? source
      : { ...source, MONGODB_URI: LOCAL_MONGODB_URI };
  const result = envSchema.safeParse(withDefaults);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
