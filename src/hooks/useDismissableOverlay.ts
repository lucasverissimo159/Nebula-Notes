import { useEffect } from 'react';

/** Shared Escape-key handling for any overlay (command palette, graph view). */
export function useDismissableOverlay(onDismiss: () => void): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onDismiss();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);
}
