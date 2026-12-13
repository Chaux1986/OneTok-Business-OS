import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface ChatMessage { id: string; senderName: string; channel: string; content: string | null; sentAt: string | null; }

const emptyForm = { senderName: "", channel: "email", content: "", sentAt: "" };

export function ChatMessagesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["chat-messages"],
    queryFn: async () => { const { data } = await api.get("/chat-messages"); return data.data as ChatMessage[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/chat-messages", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["chat-messages"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Chat message created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/chat-messages/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["chat-messages"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Chat message updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/chat-messages/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["chat-messages"] }); setDeletingId(null); toast.success("Chat message deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ChatMessage) {
    setForm({ senderName: row.senderName, channel: row.channel, content: row.content ?? "", sentAt: row.sentAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ChatMessage>[] = [
    { accessorKey: "senderName", header: "Sender", cell: ({ row }) => <span className="text-sm font-medium">{row.original.senderName}</span> },
    { accessorKey: "channel", header: "Channel", cell: ({ row }) => <span className="text-sm capitalize">{row.original.channel}</span> },
    { accessorKey: "content", header: "Content", cell: ({ row }) => <span className="text-sm">{row.original.content || "—"}</span> },
    { accessorKey: "sentAt", header: "Sent At", cell: ({ row }) => <span className="text-sm">{row.original.sentAt ? new Date(row.original.sentAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Chat Messages" subtitle="Review team chat conversations and messages."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Message</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="chat-messages"
        title="All messages"
        subtitle="Search, sort, and export messages"
        columns={columns} data={messages} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No chat messages" emptyDescription="Track messages across your communication channels."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Message</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Chat Message" : "Create Chat Message"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.senderName || !form.content}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Sender Name</label><input value={form.senderName} onChange={(e) => setForm((p) => ({ ...p, senderName: e.target.value }))} className="input" /></div>
          <div><label className="label">Channel</label><select value={form.channel} onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))} className="select"><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="slack">Slack</option><option value="teams">Teams</option><option value="sms">SMS</option></select></div>
          <div className="col-span-2"><label className="label">Sent At</label><input type="datetime-local" value={form.sentAt} onChange={(e) => setForm((p) => ({ ...p, sentAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Content</label><textarea value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
