import { useEffect } from 'react';

interface ShortcutOptions {
  key: string;
  ctrlOrCmd?: boolean;
  shift?: boolean;
  onTrigger: () => void;
  enabled?: boolean;
}

/** Registers a global keydown listener for a single key combo (e.g. Ctrl/Cmd+K). */
export function useKeyboardShortcut({
  key,
  ctrlOrCmd = false,
  shift = false,
  onTrigger,
  enabled = true,
}: ShortcutOptions): void {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      const matchesKey = event.key.toLowerCase() === key.toLowerCase();
      const matchesModifier = ctrlOrCmd ? event.metaKey || event.ctrlKey : true;
      const matchesShift = shift ? event.shiftKey : !event.shiftKey;

      if (matchesKey && matchesModifier && matchesShift) {
        event.preventDefault();
        onTrigger();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, ctrlOrCmd, shift, onTrigger, enabled]);
}
