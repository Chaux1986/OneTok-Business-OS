import type { ReactNode } from "react";


interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}


export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && (
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-muted)" }}>
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>{title}</h3>
      {description && (
        <p className="text-sm max-w-sm mb-6" style={{ color: "var(--color-text-muted)" }}>{description}</p>
      )}
      {action}
    </div>
  );
}
