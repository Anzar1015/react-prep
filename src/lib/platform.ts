const isApple =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent);

/** The label for the Ctrl key on this platform. */
export const modKey = isApple ? '⌘' : 'Ctrl';

export const isModKey = (event: { metaKey: boolean; ctrlKey: boolean }) =>
  isApple ? event.metaKey : event.ctrlKey;
