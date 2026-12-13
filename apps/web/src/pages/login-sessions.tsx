import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface LoginSession { id: string; username: string; ipAddress: string | null; userAgent: string | null; status: string; }

const emptyForm = { username: "", ipAddress: "", userAgent: "", status: "active" };

export function LoginSessionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["login-sessions"],
    queryFn: async () => { const { data } = await api.get("/login-sessions"); return data.data as LoginSession[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/login-sessions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["login-sessions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Login session created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/login-sessions/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["login-sessions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Login session updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/login-sessions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["login-sessions"] }); setDeletingId(null); toast.success("Login session deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: LoginSession) {
    setForm({ username: row.username, ipAddress: row.ipAddress ?? "", userAgent: row.userAgent ?? "", status: row.status });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<LoginSession>[] = [
    { accessorKey: "username", header: "Username", cell: ({ row }) => <span className="text-sm font-medium">{row.original.username}</span> },
    { accessorKey: "ipAddress", header: "IP Address", cell: ({ row }) => <span className="text-sm font-mono">{row.original.ipAddress || "—"}</span> },
    { accessorKey: "userAgent", header: "User Agent", cell: ({ row }) => <span className="text-sm">{row.original.userAgent ? row.original.userAgent.slice(0, 60) + (row.original.userAgent.length > 60 ? "..." : "") : "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Login Sessions" subtitle="Review active and historical login sessions."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Session</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="login-sessions"
        title="All sessions"
        subtitle="Search, sort, and export sessions"
        columns={columns} data={sessions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No login sessions" emptyDescription="Track user login sessions and activity."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Session</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Login Session" : "Create Login Session"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.username}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Username</label><input value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="input" /></div>
          <div><label className="label">IP Address</label><input value={form.ipAddress} onChange={(e) => setForm((p) => ({ ...p, ipAddress: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="active">Active</option><option value="expired">Expired</option><option value="logged_out">Logged Out</option></select></div>
          <div className="col-span-2"><label className="label">User Agent</label><input value={form.userAgent} onChange={(e) => setForm((p) => ({ ...p, userAgent: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
