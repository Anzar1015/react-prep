import { describe, expect, it } from 'vitest';
import { aiConfigFromEnv } from '../ai/config.ts';
import { LOCAL_MONGODB_URI, loadEnv } from './env.ts';

const MONGODB_URI = 'mongodb://localhost:27017/test';

describe('loadEnv', () => {
  it('fills in defaults', () => {
    const env = loadEnv({ MONGODB_URI });
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      CORS_ORIGINS: [],
      TRUST_PROXY: 0,
      APP_VERSION: 'dev',
    });
  });

  it('assumes a local database outside production', () => {
    expect(loadEnv({}).MONGODB_URI).toBe(LOCAL_MONGODB_URI);
    expect(loadEnv({ MONGODB_URI }).MONGODB_URI).toBe(MONGODB_URI);
  });

  it('parses numbers and lists', () => {
    const env = loadEnv({
      MONGODB_URI,
      PORT: '8080',
      CORS_ORIGINS: 'https://a.example, https://b.example,',
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(['https://a.example', 'https://b.example']);
  });

  it('explains everything that is wrong', () => {
    let message = '';
    try {
      loadEnv({ MONGODB_URI: 'postgres://x', PORT: 'abc' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/must start with mongodb:\/\/[\s\S]*at MONGODB_URI/);
    expect(message).toMatch(/at PORT/);
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
      /is required[\s\S]*at MONGODB_URI/,
    );
  });

  it('turns the AI tutor on only with a key', () => {
    expect(aiConfigFromEnv(loadEnv({ GEMINI_API_KEY: ' ' }))).toBeUndefined();
    expect(
      aiConfigFromEnv(loadEnv({ GEMINI_API_KEY: 'k', AI_DAILY_LIMIT_PER_USER: '5' })),
    ).toMatchObject({
      apiKey: 'k',
      model: 'gemini-helium',
      limits: { perUser: 5, global: 500 },
    });
  });
});
