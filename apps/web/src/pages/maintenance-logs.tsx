import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface MaintenanceLog { id: string; title: string; description: string | null; category: string; status: string; startedAt: string | null; completedAt: string | null; }

const emptyForm = { title: "", description: "", category: "", status: "scheduled", startedAt: "", completedAt: "" };

export function MaintenanceLogsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["maintenance-logs"],
    queryFn: async () => { const { data } = await api.get("/maintenance-logs"); return data.data as MaintenanceLog[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/maintenance-logs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["maintenance-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/maintenance-logs/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["maintenance-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/maintenance-logs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["maintenance-logs"] }); setDeletingId(null); toast.success("Log deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: MaintenanceLog) {
    setForm({ title: row.title, description: row.description ?? "", category: row.category, status: row.status, startedAt: row.startedAt ?? "", completedAt: row.completedAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<MaintenanceLog>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm capitalize">{row.original.category}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "startedAt", header: "Started", cell: ({ row }) => <span className="text-sm">{row.original.startedAt ? new Date(row.original.startedAt).toLocaleString() : "—"}</span> },
    { accessorKey: "completedAt", header: "Completed", cell: ({ row }) => <span className="text-sm">{row.original.completedAt ? new Date(row.original.completedAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Maintenance Logs" subtitle="Create, review, and manage logs."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Log</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="maintenance-logs"
        title="All logs"
        subtitle="Search, sort, and export logs"
        columns={columns} data={logs} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No logs" emptyDescription="Track system maintenance and downtime events."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Log</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Log" : "Create Log"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.title}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Title</label><input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Category</label><input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="scheduled">Scheduled</option><option value="in_progress">In Progress</option><option value="completed">Completed</option></select></div>
          <div><label className="label">Started At</label><input type="datetime-local" value={form.startedAt} onChange={(e) => setForm((p) => ({ ...p, startedAt: e.target.value }))} className="input" /></div>
          <div><label className="label">Completed At</label><input type="datetime-local" value={form.completedAt} onChange={(e) => setForm((p) => ({ ...p, completedAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
