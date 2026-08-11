import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, EmptyState, ModalV2, ConfirmDialog } from "../components/index.js";
import { useState } from "react";

export function CostCentersPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: "", name: "", description: "" });

  const { data: rawData = [], isLoading } = useQuery({
    queryKey: ["cost-centers"],
    queryFn: async () => { const { data } = await api.get("/api/cost-centers"); return data.data ?? []; },
  });

  const createMutation = useMutation({
    mutationFn: async (body: typeof form) => { const { data } = await api.post("/api/cost-centers", body); return data.data; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cost-centers"] }); setShowCreate(false); setForm({ code: "", name: "", description: "" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/api/cost-centers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cost-centers"] }); setDeleteId(null); },
  });

  const columns = [
    { header: "Code", accessorKey: "code" },
    { header: "Name", accessorKey: "name" },
    { header: "Description", accessorKey: "description" },
    { header: "Active", accessorKey: (r: { isActive: boolean }) => r.isActive ? "Yes" : "No" },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Cost Centers" subtitle="Manage cost center allocations" actions={
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ backgroundColor: "#2F7D43" }}>
          New Cost Center
        </button>
      } />

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : rawData.length === 0 ? (
        <EmptyState title="No cost centers" description="Create your first cost center." />
      ) : (
        <AdvancedDataTable columns={columns} data={rawData} />
      )}

      {showCreate && (
        <ModalV2 open={showCreate} title="New Cost Center" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>Code</label>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm mt-1" rows={3} />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm rounded-lg border" style={{ borderColor: "var(--color-border)" }}>Cancel</button>
              <button onClick={() => createMutation.mutate(form)} className="px-4 py-2 text-sm rounded-lg text-white" style={{ backgroundColor: "#2F7D43" }}>Create</button>
            </div>
          </div>
        </ModalV2>
      )}

      <ConfirmDialog open={!!deleteId} title="Delete cost center?" message="This action cannot be undone." onConfirm={() => deleteMutation.mutate(deleteId!)} onClose={() => setDeleteId(null)} />
    </div>
  );
}
