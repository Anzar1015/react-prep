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

/**
 * Caps on what one tutor request may carry. The web app trims to these before
 * sending; the API rejects anything larger.
 */
export const TUTOR_LIMITS = {
  /** Earlier turns of the conversation sent along, the new question included. */
  messages: 12,
  messageLength: 2_000,
  titleLength: 200,
  briefLength: 12_000,
  codeLength: LEARNER_LIMITS.codeLength,
  hints: 10,
  hintLength: 1_000,
  tests: 50,
  testMessageLength: 500,
  consoleLines: 20,
  consoleLineLength: 500,
  errorLength: 2_000,
} as const;

/** Caps on code review and interview debrief requests. */
export const COACH_LIMITS = {
  titleLength: TUTOR_LIMITS.titleLength,
  briefLength: TUTOR_LIMITS.briefLength,
  codeLength: LEARNER_LIMITS.codeLength,
  /** Answers the candidate gives before the interviewer sums up. */
  debriefAnswers: 3,
  messageLength: 2_000,
} as const;
