import type { Env } from '../config/env.ts';

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  /** Must match one of the redirect URIs registered with Google. */
  redirectUri: string;
}

export interface AuthConfig {
  /** The web app's origin: where sign-in sends the browser back to. */
  publicAppUrl: string;
  /** Secure cookies, which only travel over HTTPS. */
  secureCookies: boolean;
  google?: GoogleConfig;
  /** Failed sign-in attempts allowed per client every 15 minutes. */
  signInAttempts?: number;
  /** Replaced in tests, to stand in for Google. */
  fetch?: typeof fetch;
}

export function authConfigFromEnv(
  env: Pick<Env, 'PUBLIC_APP_URL' | 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET'>,
): AuthConfig {
  const { PUBLIC_APP_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env;
  return {
    publicAppUrl: PUBLIC_APP_URL,
    secureCookies: PUBLIC_APP_URL.startsWith('https:'),
    google:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? {
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
            redirectUri: `${PUBLIC_APP_URL}/api/auth/google/callback`,
          }
        : undefined,
  };
}
