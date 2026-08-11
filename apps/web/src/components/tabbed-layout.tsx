import { useState, type ReactNode } from "react";

interface Tab {
  id: string;
  label: string;
  badge?: string | number;
  content: ReactNode;
}

interface TabbedLayoutProps {
  tabs: Tab[];
  defaultTab?: string;
  className?: string;
}

export function TabbedLayout({ tabs, defaultTab, className = "" }: TabbedLayoutProps) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id || "");

  const activeContent = tabs.find((t) => t.id === activeTab)?.content;

  return (
    <div className={className}>
      <div className="flex items-center gap-1 border-b mb-6 overflow-x-auto" style={{ borderColor: "var(--color-border)" }}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors"
              style={{
                color: isActive ? "var(--color-text)" : "var(--color-text-muted)",
              }}
            >
              {tab.label}
              {tab.badge != null && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-semibold rounded-full"
                  style={{
                    backgroundColor: isActive ? "var(--color-brand-bg, rgba(211,154,41,0.15))" : "var(--color-surface-hover)",
                    color: isActive ? "var(--color-brand, #D4A934)" : "var(--color-text-secondary)",
                  }}
                >
                  {tab.badge}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full" style={{ backgroundColor: "var(--color-brand, #D4A934)" }} />
              )}
            </button>
          );
        })}
      </div>
      <div>
        {activeContent}
      </div>
    </div>
  );
}
