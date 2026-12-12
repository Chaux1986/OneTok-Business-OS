import type { ReactElement, ReactNode } from "react";

type TableRow = Record<string, unknown> & { id: string | number };


interface DataTableProps<T extends TableRow> {
  columns: { key: string; label: string; className?: string; render?: (row: T) => ReactNode }[];
  data: T[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
}


export function DataTable<T extends TableRow>({ columns, data, emptyTitle = "No data", emptyDescription, emptyAction, onRowClick }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="empty-state py-14">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3 border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)", color: "var(--color-text-muted)" }}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        </div>
        <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>{emptyTitle}</h3>
        {emptyDescription && <p className="text-xs mb-4 max-w-sm" style={{ color: "var(--color-text-muted)" }}>{emptyDescription}</p>}
        {emptyAction}
      </div>
    );
  }

  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.className}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr
                key={row.id || i}
                onClick={() => onRowClick?.(row)}
                className={onRowClick ? "cursor-pointer" : ""}
              >
                {columns.map((col) => (
                  <td key={col.key} className={col.className}>
                    {col.render ? col.render(row) : row[col.key] as ReactNode}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
