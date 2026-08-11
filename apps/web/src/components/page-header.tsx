import type { ReactNode } from "react";


interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
}


export function PageHeader({ title, subtitle, action, secondaryAction }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>{title}</h1>
        {subtitle && (
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>{subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        {secondaryAction}
        {action}
      </div>
    </div>
  );
}
