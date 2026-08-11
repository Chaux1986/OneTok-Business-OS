import { type ReactNode } from "react";


interface StatItem {
  label: string;
  value: string | number;
  icon?: ReactNode;
  trend?: { value: string; direction: "up" | "down" | "neutral"; label?: string };
  accent?: string;
  onClick?: () => void;
}


interface StatsGridProps {
  stats: StatItem[];
  columns?: 2 | 3 | 4 | 6;
}


const COL_MAP = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  6: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
};


export function StatsGrid({ stats, columns = 3 }: StatsGridProps) {
  if (stats.length === 0) return null;

  return (
    <div className={`grid grid-cols-1 ${COL_MAP[columns]} gap-4`}>
      {stats.map((stat) => (
        <div
          key={stat.label}
          onClick={stat.onClick}
          style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
          className={`relative overflow-hidden border rounded-xl p-5 transition-all duration-200 ${
            stat.onClick ? "cursor-pointer hover:shadow-card-hover" : "hover:shadow-sm"
          }`}
        >
          {stat.accent && (
            <div className={`absolute top-0 left-0 w-24 h-24 bg-gradient-to-br ${stat.accent} to-transparent rounded-br-full`} />
          )}
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              {stat.icon ? (
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                  {stat.icon}
                </div>
              ) : (
                <div className="w-10 h-10" />
              )}
              {stat.trend && (
                <div className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                  stat.trend.direction === "up"
                    ? "bg-success-50 text-success-700"
                    : stat.trend.direction === "down"
                      ? "bg-danger-50 text-danger-700"
                      : ""
                }`} style={stat.trend.direction === "neutral" ? { backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-secondary)" } : undefined}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    {stat.trend.direction === "up" ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
                    ) : stat.trend.direction === "down" ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6L9 12.75l4.286-4.286a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94 2.28m5.94-2.28l-2.28 5.941" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.75l4.5-4.5 3.75 3.75 4.5-4.5M21 9.75l-4.5 4.5-3.75-3.75-4.5 4.5" />
                    )}
                  </svg>
                  {stat.trend.value}
                </div>
              )}
            </div>
            <p className="text-2xl font-bold mb-0.5 tracking-tight" style={{ color: "var(--color-text)" }}>{stat.value}</p>
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>{stat.label}</p>
            {stat.trend?.label && (
              <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{stat.trend.label}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
