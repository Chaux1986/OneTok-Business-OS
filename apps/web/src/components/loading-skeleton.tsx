export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 border-b" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <div key={i} className="h-4 flex-1 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
          ))}
        </div>
      </div>
      <div className="p-5 space-y-4">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-4">
            {Array.from({ length: columns }).map((_, c) => (
              <div key={c} className="h-4 flex-1 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}


export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5">
          <div className="h-4 w-24 rounded animate-pulse mb-3" style={{ backgroundColor: "var(--color-surface-hover)" }} />
          <div className="h-8 w-32 rounded animate-pulse mb-2" style={{ backgroundColor: "var(--color-surface-hover)" }} />
          <div className="h-3 w-16 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      ))}
    </div>
  );
}


export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i}>
          <div className="h-4 w-20 rounded animate-pulse mb-1" style={{ backgroundColor: "var(--color-surface-hover)" }} />
          <div className="h-10 w-full rounded-lg animate-pulse" style={{ backgroundColor: "var(--color-surface-hover)" }} />
        </div>
      ))}
    </div>
  );
}


export function LineSkeleton({ className = "" }: { className?: string }) {
  return <div className={`rounded animate-pulse ${className}`} style={{ backgroundColor: "var(--color-surface-hover)" }} />;
}
