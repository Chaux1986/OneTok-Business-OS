import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface UserActivityLog { id: string; username: string; action: string; entityType: string | null; entityId: string | null; details: string | null; createdAt: string | null; }

const emptyForm = { username: "", action: "", entityType: "", entityId: "", details: "", createdAt: "" };

export function UserActivityLogsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["user-activity-logs"],
    queryFn: async () => { const { data } = await api.get("/user-activity-logs"); return data.data as UserActivityLog[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/user-activity-logs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["user-activity-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/user-activity-logs/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["user-activity-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/user-activity-logs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["user-activity-logs"] }); setDeletingId(null); toast.success("Log deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: UserActivityLog) {
    setForm({ username: row.username, action: row.action, entityType: row.entityType ?? "", entityId: row.entityId ?? "", details: row.details ?? "", createdAt: row.createdAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<UserActivityLog>[] = [
    { accessorKey: "username", header: "User", cell: ({ row }) => <span className="text-sm font-medium">{row.original.username}</span> },
    { accessorKey: "action", header: "Action", cell: ({ row }) => <span className="text-sm">{row.original.action}</span> },
    { accessorKey: "entityType", header: "Entity", cell: ({ row }) => <span className="text-sm capitalize">{row.original.entityType || "—"}</span> },
    { accessorKey: "entityId", header: "Entity ID", cell: ({ row }) => <span className="text-sm">{row.original.entityId || "—"}</span> },
    { accessorKey: "createdAt", header: "Created At", cell: ({ row }) => <span className="text-sm">{row.original.createdAt ? new Date(row.original.createdAt).toLocaleString() : "—"}</span> },
    { accessorKey: "details", header: "Details", cell: ({ row }) => <span className="text-sm">{row.original.details || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="User Activity Logs" subtitle="Audit user actions across the workspace."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Log</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="user-activity-logs"
        title="All logs"
        subtitle="Search, sort, and export logs"
        columns={columns} data={logs} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No logs" emptyDescription="Track user actions and system activity."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Log</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Log" : "Create Log"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.username || !form.action}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Username</label><input value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="input" /></div>
          <div><label className="label">Action</label><input value={form.action} onChange={(e) => setForm((p) => ({ ...p, action: e.target.value }))} className="input" /></div>
          <div><label className="label">Entity Type</label><input value={form.entityType} onChange={(e) => setForm((p) => ({ ...p, entityType: e.target.value }))} className="input" /></div>
          <div><label className="label">Entity ID</label><input value={form.entityId} onChange={(e) => setForm((p) => ({ ...p, entityId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Created At</label><input type="datetime-local" value={form.createdAt} onChange={(e) => setForm((p) => ({ ...p, createdAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Details</label><textarea value={form.details} onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
