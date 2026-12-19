const RELOAD_KEY = 'reactprep:chunk-reload';
const RETRY_AFTER_MS = 10_000;

/** Browsers word a failed dynamic import differently. */
export function isChunkLoadError(error: unknown) {
  return (
    error instanceof Error &&
    /dynamically imported module|module script failed|Unable to preload/i.test(
      error.message,
    )
  );
}

/**
 * After a new deploy, an open tab still asks for the old version's file names,
 * which no longer exist. Reload once to fetch the new version. The timestamp
 * stops a reload loop when the files are missing for another reason.
 */
export function reloadOnStaleChunks() {
  window.addEventListener('vite:preloadError', (event) => {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RETRY_AFTER_MS) return; // Let the error page show.
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    event.preventDefault();
    window.location.reload();
  });
}
