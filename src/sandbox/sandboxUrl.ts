/** Served by plugins/sandboxRuntime.ts. */
export const SANDBOX_URL = `${import.meta.env.BASE_URL}sandbox.html`;

/** Scripts only: no same-origin access, so learner code can't reach the app. */
export const SANDBOX_PERMISSIONS = 'allow-scripts allow-forms';
