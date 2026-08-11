import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge } from "../components/index.js";

interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
}

interface User {
  id: string;
  name?: string;
  email?: string;
}

export function AuditPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["auditLogs", page],
    queryFn: async () => {
      const { data } = await api.get(`/audit-logs?page=${page}`);
      return data.data as AuditLog[];
    },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data } = await api.get("/users");
      return data.data as User[];
    },
  });

  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const user of users) {
      map.set(user.id, user.name || user.email || user.id);
    }
    return map;
  }, [users]);

  const uniqueActions = useMemo(() => {
    const s = new Set<string>();
    for (const log of logs) s.add(log.action);
    return Array.from(s).sort();
  }, [logs]);

  const uniqueEntities = useMemo(() => {
    const s = new Set<string>();
    for (const log of logs) s.add(log.entityType);
    return Array.from(s).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (actionFilter !== "all" && log.action !== actionFilter) return false;
      if (entityFilter !== "all" && log.entityType !== entityFilter) return false;
      if (dateFrom && new Date(log.createdAt) < new Date(dateFrom)) return false;
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(log.createdAt) > end) return false;
      }
      return true;
    });
  }, [logs, actionFilter, entityFilter, dateFrom, dateTo]);

  function formatRelative(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  }

  function actionVariant(action: string): "success" | "warning" | "danger" | "neutral" | "brand" {
    if (action === "login") return "brand";
    if (action === "register") return "success";
    if (action.includes("delete") || action.includes("remove")) return "danger";
    if (action.includes("create") || action.includes("assign")) return "warning";
    return "neutral";
  }

  function toggleExpand(id: string) {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const columns: ColumnDef<AuditLog>[] = [
    {
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <StatusBadge status={row.original.action} variant={actionVariant(row.original.action)}>
          {row.original.action}
        </StatusBadge>
      ),
    },
    {
      id: "user",
      header: "User",
      cell: ({ row }) => (
        <span className="text-sm" style={{ color: "var(--color-text)" }}>
          {row.original.userId
            ? userMap.get(row.original.userId) ||
              (row.original.userId.length > 8
                ? row.original.userId.slice(0, 8) + "..."
                : row.original.userId)
            : "—"}
        </span>
      ),
    },
    {
      id: "entityType",
      header: "Entity",
      cell: ({ row }) => (
        <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          <span className="font-mono">{row.original.entityType}</span>
          {row.original.entityId && (
            <span className="ml-1">
              <span title={row.original.entityId} className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                ({row.original.entityId.slice(0, 8)}...)
              </span>
            </span>
          )}
        </span>
      ),
    },
    {
      id: "description",
      header: "Description",
      cell: ({ row }) => (
        <span
          className="text-sm truncate block"
          style={{ maxWidth: 250, color: "var(--color-text-secondary)" }}
        >
          {row.original.description || "—"}
        </span>
      ),
    },
    {
      id: "userAgent",
      header: "User Agent",
      cell: ({ row }) => (
        <span
          className="text-xs font-mono truncate block"
          style={{ maxWidth: 180, color: "var(--color-text-secondary)" }}
          title={row.original.userAgent ?? undefined}
        >
          {row.original.userAgent || "—"}
        </span>
      ),
    },
    {
      id: "ipAddress",
      header: "IP",
      cell: ({ row }) => (
        <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>
          {row.original.ipAddress || "—"}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Time",
      cell: ({ row }) => (
        <span
          className="text-sm"
          title={new Date(row.original.createdAt).toLocaleString()}
          style={{ color: "var(--color-text-secondary)" }}
        >
          {formatRelative(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "metadata",
      header: "",
      meta: { className: "w-20" },
      cell: ({ row }) =>
        row.original.metadata ? (
          <button
            onClick={() => toggleExpand(row.original.id)}
            className="text-xs font-medium px-2 py-1 rounded transition-colors"
            style={{
              color: "var(--color-brand)",
              backgroundColor: expandedRows.has(row.original.id)
                ? "color-mix(in srgb, var(--color-brand) 12%, transparent)"
                : "transparent",
            }}
          >
            {expandedRows.has(row.original.id) ? "Hide" : "Details"}
          </button>
        ) : null,
    },
  ];

  return (
    <div className="page-container">
      <div className="flex items-center justify-between">
        <PageHeaderV2 title="Audit Log" subtitle="Track all actions in your organization" />
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ["auditLogs"] })}
          className="btn-ghost p-2 rounded-lg transition-colors"
          title="Refresh"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
          </svg>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        <button
          onClick={() => setActionFilter("all")}
          className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
            actionFilter === "all"
              ? "bg-brand-600 text-white"
              : ""
          }`}
          style={actionFilter !== "all" ? { backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-secondary)" } : undefined}
        >
          All
        </button>
        {uniqueActions.map((action) => (
          <button
            key={action}
            onClick={() => setActionFilter(action)}
            className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
              actionFilter === action
                ? "bg-brand-600 text-white"
                : ""
            }`}
            style={actionFilter !== action ? { backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-secondary)" } : undefined}
          >
            {action}
          </button>
        ))}
      </div>

      <div
        className="flex flex-wrap items-center gap-3 mb-4 p-3 rounded-lg"
        style={{ backgroundColor: "var(--color-card)", border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)" }}
      >
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="text-sm px-3 py-1.5 rounded-md outline-none"
          style={{
            backgroundColor: "var(--color-surface)",
            color: "var(--color-text)",
            border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
          }}
        >
          <option value="all">All Actions</option>
          {uniqueActions.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="text-sm px-3 py-1.5 rounded-md outline-none"
          style={{
            backgroundColor: "var(--color-surface)",
            color: "var(--color-text)",
            border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
          }}
        >
          <option value="all">All Entities</option>
          {uniqueEntities.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="text-sm px-3 py-1.5 rounded-md outline-none"
          style={{
            backgroundColor: "var(--color-surface)",
            color: "var(--color-text)",
            border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
          }}
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="text-sm px-3 py-1.5 rounded-md outline-none"
          style={{
            backgroundColor: "var(--color-surface)",
            color: "var(--color-text)",
            border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
          }}
        />
      </div>

      <AdvancedDataTable
        columns={columns}
        data={filteredLogs}
        isLoading={isLoading}
        searchable={true}
        pageSize={filteredLogs.length || 10}
        pageSizeOptions={[filteredLogs.length || 10]}
        emptyTitle="No audit logs yet"
        emptyDescription="Audit logs will appear here as actions are performed."
      />

      {filteredLogs.map(
        (log) =>
          expandedRows.has(log.id) &&
          log.metadata && (
            <div
              key={`meta-${log.id}`}
              className="px-4 py-3 text-xs font-mono whitespace-pre-wrap rounded-b-lg"
              style={{
                backgroundColor: "var(--color-surface)",
                color: "var(--color-text-secondary)",
                borderLeft: "2px solid var(--color-brand)",
              }}
            >
              {JSON.stringify(log.metadata, null, 2)}
            </div>
          ),
      )}

      <div
        className="flex items-center justify-between px-5 py-3 border-t"
        style={{ borderColor: "color-mix(in srgb, var(--color-text) 15%, transparent)" }}
      >
        <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          Page {page}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors disabled:opacity-40"
            style={{
              backgroundColor: "var(--color-surface)",
              color: "var(--color-text)",
              border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
            }}
          >
            Previous
          </button>
          <button
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 text-xs font-medium rounded-md transition-colors disabled:opacity-40"
            style={{
              backgroundColor: "var(--color-surface)",
              color: "var(--color-text)",
              border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
            }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
