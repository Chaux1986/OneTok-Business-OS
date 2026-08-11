import { useEffect, type ReactNode, useRef } from "react";

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: "right" | "left";
}

export function SlideOver({ open, onClose, title, children, footer, side = "right" }: SlideOverProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) {
      window.addEventListener("keydown", handleEscape);
      return () => window.removeEventListener("keydown", handleEscape);
    }
  }, [open, onClose]);

  if (!open) return null;

  const translateFrom = side === "right" ? "translate-x-full" : "-translate-x-full";
  const translateTo = side === "right" ? "translate-x-0" : "translate-x-0";

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={`absolute inset-y-0 ${side === "right" ? "right-0" : "left-0"} w-full max-w-lg bg-white dark:bg-[#1a1a2e] shadow-2xl flex flex-col transition-transform duration-300 ease-out ${open ? translateTo : translateFrom}`}
        style={{ borderLeft: side === "right" ? "1px solid var(--color-border)" : undefined, borderRight: side === "left" ? "1px solid var(--color-border)" : undefined }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{title}</h2>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors hover:bg-surface-100"
            style={{ color: "var(--color-text-muted)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>

        {footer && (
          <div className="flex items-center justify-end gap-3 px-5 py-4 border-t flex-shrink-0" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
