import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useParams } from "react-router-dom";

interface Account {
  id: string; code: string; name: string; type: string;
  subType?: string | null; description?: string | null;
  parentId?: string | null; isActive: boolean; isSystem: boolean;
  currency: string; createdAt: string;
}

const typeColors: Record<string, string> = {
  asset: "text-blue-600 bg-blue-100", liability: "text-orange-600 bg-orange-100",
  equity: "text-green-600 bg-green-100", revenue: "text-purple-600 bg-purple-100",
  expense: "text-red-600 bg-red-100", cogs: "text-yellow-600 bg-yellow-100",
};

export function AccountDetailPage() {
  const { id } = useParams();

  const { data: account, isLoading } = useQuery({
    queryKey: ["account", id],
    queryFn: async () => { const { data } = await api.get(`/accounts/${id}`); return data.data as Account; },
  });

  const { data: children = [] } = useQuery({
    queryKey: ["account-children", id],
    queryFn: async () => { const { data } = await api.get(`/accounts/${id}/children`); return data.data as Account[]; },
    enabled: !!id,
  });

  if (isLoading) return <div className="page-container"><div className="animate-pulse space-y-4"><div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} /></div></div>;
  if (!account) return <div className="page-container"><div className="text-center py-12"><h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Account not found</h2></div></div>;

  return (
    <div className="page-container">
      <PageHeaderV2 title={`${account.code} — ${account.name}`}
        subtitle={`${account.type}${account.subType ? ` · ${account.subType}` : ""} · ${account.isActive ? "Active" : "Inactive"}${account.isSystem ? " · System" : ""}`} />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Type</p>
          <p className="text-sm font-bold mt-1"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${typeColors[account.type] ?? "text-gray-600 bg-gray-100"}`}>{account.type}</span></p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Code</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{account.code}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Currency</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{account.currency}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <p className="text-sm font-bold mt-1"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${account.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{account.isActive ? "Active" : "Inactive"}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Code</span><span className="font-mono" style={{ color: "var(--color-text)" }}>{account.code}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Name</span><span style={{ color: "var(--color-text)" }}>{account.name}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Type</span><span style={{ color: "var(--color-text)" }}>{account.type}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Sub Type</span><span style={{ color: "var(--color-text)" }}>{account.subType ?? "—"}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Currency</span><span style={{ color: "var(--color-text)" }}>{account.currency}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>System Account</span><span style={{ color: "var(--color-text)" }}>{account.isSystem ? "Yes" : "No"}</span></div>
          </div>
          {account.description && <p className="text-sm pt-2" style={{ color: "var(--color-text-secondary)" }}>{account.description}</p>}
        </div>

        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Children ({children.length})</h3>
          {children.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>No child accounts</p>
          ) : (
            <div className="space-y-1">
              {children.map((c) => (
                <div key={c.id} className="flex justify-between items-center py-1 border-b text-sm" style={{ borderColor: "var(--color-border)" }}>
                  <span style={{ color: "var(--color-text)" }}><span className="font-mono">{c.code}</span> — {c.name}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColors[c.type] ?? "text-gray-600 bg-gray-100"}`}>{c.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
