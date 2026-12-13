import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SmsMessage { id: string; phoneNumber: string; message: string | null; status: string; }

const emptyForm = { phoneNumber: "", message: "", status: "sent" };

export function SmsMessagesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["sms-messages"],
    queryFn: async () => { const { data } = await api.get("/sms-messages"); return data.data as SmsMessage[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/sms-messages", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sms-messages"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("SMS message created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/sms-messages/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sms-messages"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("SMS message updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sms-messages/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sms-messages"] }); setDeletingId(null); toast.success("SMS message deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SmsMessage) {
    setForm({ phoneNumber: row.phoneNumber, message: row.message ?? "", status: row.status });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SmsMessage>[] = [
    { accessorKey: "phoneNumber", header: "Phone Number", cell: ({ row }) => <span className="text-sm font-medium font-mono">{row.original.phoneNumber}</span> },
    { accessorKey: "message", header: "Message", cell: ({ row }) => <span className="text-sm">{row.original.message || "—"}</span> },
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
      <PageHeaderV2 title="SMS Messages" subtitle="Review SMS messages sent from the workspace."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New SMS</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="sms-messages"
        title="All messages"
        subtitle="Search, sort, and export messages"
        columns={columns} data={messages} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No SMS messages" emptyDescription="Send and track text message communications."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create SMS</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit SMS Message" : "Create SMS Message"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.phoneNumber || !form.message}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Phone Number</label><input value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="draft">Draft</option><option value="sent">Sent</option><option value="failed">Failed</option></select></div>
          <div className="col-span-2"><label className="label">Message</label><textarea value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
