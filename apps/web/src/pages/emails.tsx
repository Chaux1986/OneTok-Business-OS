import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Email { id: string; toAddress: string; fromAddress: string; subject: string; body: string | null; status: string; }

const emptyForm = { toAddress: "", fromAddress: "", subject: "", body: "", status: "sent" };

export function EmailsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: emails = [], isLoading } = useQuery({
    queryKey: ["emails"],
    queryFn: async () => { const { data } = await api.get("/emails"); return data.data as Email[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/emails", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["emails"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Email created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/emails/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["emails"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Email updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/emails/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["emails"] }); setDeletingId(null); toast.success("Email deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Email) {
    setForm({ toAddress: row.toAddress, fromAddress: row.fromAddress, subject: row.subject, body: row.body ?? "", status: row.status });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Email>[] = [
    { accessorKey: "toAddress", header: "To Address", cell: ({ row }) => <span className="text-sm font-medium">{row.original.toAddress}</span> },
    { accessorKey: "fromAddress", header: "From Address", cell: ({ row }) => <span className="text-sm">{row.original.fromAddress}</span> },
    { accessorKey: "subject", header: "Subject", cell: ({ row }) => <span className="text-sm">{row.original.subject}</span> },
    { accessorKey: "body", header: "Body", cell: ({ row }) => <span className="text-sm">{row.original.body || "—"}</span> },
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
      <PageHeaderV2 title="Emails" subtitle="Review outbound and inbound email activity."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Email</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="emails"
        title="All emails"
        subtitle="Search, sort, and export emails"
        columns={columns} data={emails} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No emails" emptyDescription="Compose and track outgoing emails."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Email</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Email" : "Create Email"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.toAddress || !form.subject}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">To Address</label><input value={form.toAddress} onChange={(e) => setForm((p) => ({ ...p, toAddress: e.target.value }))} className="input" /></div>
          <div><label className="label">From Address</label><input value={form.fromAddress} onChange={(e) => setForm((p) => ({ ...p, fromAddress: e.target.value }))} className="input" /></div>
          <div><label className="label">Subject</label><input value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="draft">Draft</option><option value="sent">Sent</option><option value="failed">Failed</option></select></div>
          <div className="col-span-2"><label className="label">Body</label><textarea value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
