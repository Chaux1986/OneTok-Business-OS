import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Interaction { id: string; subject: string; type: string; direction: string; accountId: string; description: string | null; occurredAt: string; }
interface CrmAccount { id: string; name: string; }

const emptyForm = { subject: "", type: "call", direction: "inbound", accountId: "", description: "", occurredAt: "" };

export function InteractionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: interactions = [], isLoading } = useQuery({
    queryKey: ["interactions"],
    queryFn: async () => { const { data } = await api.get("/interactions"); return data.data as Interaction[]; },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["crm-accounts"],
    queryFn: async () => { const { data } = await api.get("/crm-accounts"); return data.data as CrmAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/interactions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["interactions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Interaction created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/interactions/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["interactions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Interaction updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/interactions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["interactions"] }); setDeletingId(null); toast.success("Interaction deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Interaction) {
    setForm({ subject: row.subject, type: row.type, direction: row.direction, accountId: row.accountId, description: row.description ?? "", occurredAt: row.occurredAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Interaction>[] = [
    { accessorKey: "subject", header: "Subject", cell: ({ row }) => <span className="text-sm font-medium">{row.original.subject}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "direction", header: "Direction", cell: ({ row }) => <StatusBadge status={row.original.direction} /> },
    { accessorKey: "accountId", header: "Account", cell: ({ row }) => <span className="text-sm">{accounts.find((a) => a.id === row.original.accountId)?.name || "—"}</span> },
    { accessorKey: "occurredAt", header: "Occurred At", cell: ({ row }) => <span className="text-sm">{row.original.occurredAt ? new Date(row.original.occurredAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Interactions" subtitle="Review customer interactions and touchpoints."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Interaction</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="interactions"
        title="All interactions"
        subtitle="Search, sort, and export interactions"
        columns={columns} data={interactions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No interactions" emptyDescription="Log calls, emails, and meetings with your accounts."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Interaction</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Interaction" : "Create Interaction"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.subject || !form.accountId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Subject</label><input value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="input" /></div>
          <div><label className="label">Account</label>
            <select value={form.accountId} onChange={(e) => setForm((p) => ({ ...p, accountId: e.target.value }))} className="select"><option value="">Select account</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div><label className="label">Type</label><select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select"><option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option><option value="note">Note</option><option value="other">Other</option></select></div>
          <div><label className="label">Direction</label><select value={form.direction} onChange={(e) => setForm((p) => ({ ...p, direction: e.target.value }))} className="select"><option value="inbound">Inbound</option><option value="outbound">Outbound</option></select></div>
          <div className="col-span-2"><label className="label">Occurred At</label><input type="datetime-local" value={form.occurredAt} onChange={(e) => setForm((p) => ({ ...p, occurredAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
