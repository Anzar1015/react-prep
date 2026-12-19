import { z } from 'zod';

const logLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

/** Unset and empty (`NAME=` in a .env file) both mean "not configured". */
const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z
  .object({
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
    /**
     * The web app's address, as the browser sees it. Sign-in redirects go here,
     * and only pages from it (or CORS_ORIGINS) may send writes.
     */
    PUBLIC_APP_URL: z
      .url({ protocol: /^https?$/, error: 'must be an http:// or https:// address' })
      .transform((url) => new URL(url).origin),
    /** Both, or neither: Google sign-in is offered only when they're set. */
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,
    /** From Google AI Studio. The AI tutor is offered only when it's set. */
    GEMINI_API_KEY: optionalString,
    /** Any Gemini model the key can use; the default is on the free tier. */
    AI_MODEL: z.string().trim().min(1).default('gemini-helium'),
    /** Tutor questions each learner may ask per day (UTC). */
    AI_DAILY_LIMIT_PER_USER: z.coerce.number().int().positive().default(30),
    /** Tutor questions for everyone together per day, to stay inside the key's quota. */
    AI_DAILY_LIMIT_GLOBAL: z.coerce.number().int().positive().default(500),
  })
  .refine((env) => Boolean(env.GOOGLE_CLIENT_ID) === Boolean(env.GOOGLE_CLIENT_SECRET), {
    path: ['GOOGLE_CLIENT_SECRET'],
    message: 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together',
  });

export type Env = z.infer<typeof envSchema>;

export const LOCAL_MONGODB_URI = 'mongodb://localhost:27017/reactprep';
export const LOCAL_APP_URL = 'http://localhost:5180';

/** Reads and checks the configuration once, at startup, and fails loudly if it's wrong. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  // In development, local addresses are the obvious guess; production must say.
  const withDefaults =
    source.NODE_ENV === 'production'
      ? source
      : {
          MONGODB_URI: LOCAL_MONGODB_URI,
          PUBLIC_APP_URL: LOCAL_APP_URL,
          ...Object.fromEntries(Object.entries(source).filter(([, value]) => value)),
        };
  const result = envSchema.safeParse(withDefaults);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
