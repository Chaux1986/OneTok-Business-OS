import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Insight { id: string; title: string; description: string | null; insightType: string; data: string | null; isActive: boolean; }

const emptyForm = { title: "", description: "", insightType: "", data: "", isActive: true };

export function InsightsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: insights = [], isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => { const { data } = await api.get("/insights"); return data.data as Insight[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/insights", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["insights"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Insight created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/insights/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["insights"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Insight updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/insights/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["insights"] }); setDeletingId(null); toast.success("Insight deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Insight) {
    setForm({ title: row.title, description: row.description ?? "", insightType: row.insightType, data: row.data ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Insight>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "insightType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.insightType}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "data", header: "Data", cell: ({ row }) => <span className="text-sm">{row.original.data || "—"}</span> },
    { accessorKey: "isActive", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Insights" subtitle="Review generated insights across the business."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Insight</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="insights"
        title="All insights"
        subtitle="Search, sort, and export insights"
        columns={columns} data={insights} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No insights" emptyDescription="Generate AI-powered business insights."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Insight</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Insight" : "Create Insight"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.title || !form.insightType}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Title</label><input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Insight Type</label><input value={form.insightType} onChange={(e) => setForm((p) => ({ ...p, insightType: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Data</label><textarea value={form.data} onChange={(e) => setForm((p) => ({ ...p, data: e.target.value }))} className="input" rows={3} /></div>
          <div className="col-span-2"><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
