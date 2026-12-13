import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface ApiKey {
  id: string; name: string; prefix: string; permissions: string[];
  lastUsedAt: string | null; expiresAt: string | null;
  isActive: boolean; createdAt: string;
}

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [showKey, setShowKey] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", expiresAt: "" });

  const { data: keys = [], isLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: async () => { const { data } = await api.get("/api-keys"); return data.data as ApiKey[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => {
      const payload: Record<string, unknown> = { name: d.name };
      if (d.expiresAt) payload.expiresAt = new Date(d.expiresAt).toISOString();
      return api.post("/api-keys", payload);
    },
    onSuccess: (res) => { queryClient.invalidateQueries({ queryKey: ["api-keys"] }); setShowForm(false); setForm({ name: "", expiresAt: "" }); setShowKey(res.data.data.rawKey); toast.success("API key created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => api.put(`/api-keys/${id}`, { isActive }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["api-keys"] }); toast.success("API key updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/api-keys/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["api-keys"] }); toast.success("API key deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<ApiKey>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "prefix", header: "Key Prefix", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.prefix}...</span> },
    { accessorKey: "lastUsedAt", header: "Last Used", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.lastUsedAt ? new Date(row.original.lastUsedAt).toLocaleDateString() : "Never"}</span> },
    { accessorKey: "expiresAt", header: "Expires", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.expiresAt ? new Date(row.original.expiresAt).toLocaleDateString() : "Never"}</span> },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <button
          onClick={() => toggleMutation.mutate({ id: row.original.id, isActive: !row.original.isActive })}
          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${row.original.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
        >
          {row.original.isActive ? "Active" : "Inactive"}
        </button>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => { if (confirm("Delete this API key?")) deleteMutation.mutate(row.original.id); }} className="text-xs px-2 py-1 rounded" style={{ color: "var(--color-danger)" }}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="API Keys" subtitle="Issue and manage API keys for integrations."
        actions={<button className="btn-primary" onClick={() => { setForm({ name: "", expiresAt: "" }); setShowForm(true); }}>Create API Key</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="api-keys"
        title="All API keys"
        subtitle="Search, sort, and export API keys"
        columns={columns} data={keys} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No API keys yet" emptyDescription="Create API keys for programmatic access."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ name: "", expiresAt: "" }); setShowForm(true); }}>Create API Key</button>} />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create API Key"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. Production API Key" required />
          </div>
          <div className="col-span-2">
            <label className="label">Expires At (optional)</label>
            <input type="date" value={form.expiresAt} onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>

      <ModalV2 open={!!showKey} onClose={() => setShowKey(null)} title="API Key Created">
        <p className="text-sm mb-2" style={{ color: "var(--color-text)" }}>Copy this key now. You won't be able to see it again.</p>
        <div className="p-3 rounded-lg font-mono text-sm break-all select-all" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", border: "1px solid var(--color-border)" }}>
          {showKey}
        </div>
      </ModalV2>
    </div>
  );
}
