import { useEffect } from 'react';
import { isModKey } from '@/lib/platform';

/** Ctrl+Enter (⌘+Enter on Apple devices) runs the tests from anywhere on the page. */
export function useCheckShortcut(runChecks: () => Promise<void>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !isModKey(event)) return;
      event.preventDefault();
      event.stopPropagation();
      void runChecks();
    };
    // Capture, so the editor doesn't treat it as a new line first.
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [runChecks]);
}
