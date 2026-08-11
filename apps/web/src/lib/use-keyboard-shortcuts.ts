import { useEffect, useCallback } from "react";

type ShortcutHandler = (e: KeyboardEvent) => void;

interface Shortcut {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  handler: ShortcutHandler;
}

export function useKeyboardShortcuts(shortcuts: Shortcut[], enabled = true) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;
      const target = e.target as HTMLElement;
      const isInput = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;

      for (const s of shortcuts) {
        const ctrlOrMeta = s.ctrl || s.meta;
        const matches = (
          e.key.toLowerCase() === s.key.toLowerCase() &&
          (ctrlOrMeta ? (e.ctrlKey || e.metaKey) : !e.ctrlKey && !e.metaKey) &&
          (s.shift ? e.shiftKey : !e.shiftKey)
        );

        if (matches) {
          if (ctrlOrMeta || s.key === "Escape") {
            e.preventDefault();
            s.handler(e);
          } else if (!isInput) {
            e.preventDefault();
            s.handler(e);
          }
        }
      }
    },
    [shortcuts, enabled],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
