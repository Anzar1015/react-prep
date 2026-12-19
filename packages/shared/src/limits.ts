// No zod here: the web app's main bundle imports these without the schemas.

/** Caps that keep one account's data, and any one request, a sensible size. */
export const LEARNER_LIMITS = {
  codeLength: 30_000,
  storageKeys: 50,
  storageValueLength: 20_000,
  drafts: 100,
  completed: 200,
  interviews: 10,
} as const;
