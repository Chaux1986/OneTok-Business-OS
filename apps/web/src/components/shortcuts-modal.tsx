import { useEffect } from "react";
import { useKeyboardShortcuts } from "../lib/use-keyboard-shortcuts.js";

interface ShortcutEntry {
  keys: string[];
  label: string;
}

const SHORTCUTS: ShortcutEntry[] = [
  { keys: ["Ctrl", "K"], label: "Open command palette" },
  { keys: ["?"], label: "Show keyboard shortcuts" },
  { keys: ["Esc"], label: "Close modals and dialogs" },
  { keys: ["G", "D"], label: "Go to Dashboard" },
  { keys: ["G", "I"], label: "Go to Invoices" },
  { keys: ["G", "C"], label: "Go to Customers" },
  { keys: ["G", "S"], label: "Go to Suppliers" },
  { keys: ["G", "B"], label: "Go to Bills" },
  { keys: ["G", "P"], label: "Go to Products" },
  { keys: ["G", "U"], label: "Go to Users" },
  { keys: ["G", "A"], label: "Go to Chart of Accounts" },
  { keys: ["G", "E"], label: "Go to Journal Entries" },
];

function KeyCombo({ keys }: { keys: string[] }) {
  return (
    <div className="flex items-center gap-1">
      {keys.map((k, i) => (
        <span key={i} className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded border min-w-[22px] text-center"
            style={{
              backgroundColor: "var(--color-surface-hover)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-secondary)",
            }}
          >
            {k}
          </kbd>
          {i < keys.length - 1 && <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>then</span>}
        </span>
      ))}
    </div>
  );
}

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useKeyboardShortcuts([
    { key: "Escape", handler: onClose },
  ], open);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl shadow-modal overflow-hidden animate-slide-up"
        style={{ backgroundColor: "var(--color-card)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Keyboard Shortcuts</h2>
          <button onClick={onClose} className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
            style={{ color: "var(--color-text-muted)" }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--color-surface-hover)"}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-4 space-y-3 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map((shortcut, i) => (
            <div key={i} className="flex items-center justify-between py-1">
              <span className="text-sm" style={{ color: "var(--color-text)" }}>{shortcut.label}</span>
              <KeyCombo keys={shortcut.keys} />
            </div>
          ))}
        </div>

        <div className="px-6 py-3 border-t" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface-hover)" }}>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            Press <kbd className="px-1 py-0.5 text-[11px] font-mono rounded border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>?</kbd> anytime to open this panel
          </p>
        </div>
      </div>
    </div>
  );
}
