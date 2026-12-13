import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Feedback { id: string; customerName: string; subject: string; rating: number | null; comments: string | null; status: string; }

const emptyForm = { customerName: "", subject: "", rating: "", comments: "", status: "new" };

export function FeedbackPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: feedback = [], isLoading } = useQuery({
    queryKey: ["feedback"],
    queryFn: async () => { const { data } = await api.get("/feedback"); return data.data as Feedback[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/feedback", { ...d, rating: Number(d.rating) }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["feedback"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Feedback created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/feedback/${editingId}`, { ...d, rating: Number(d.rating) }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["feedback"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Feedback updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/feedback/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["feedback"] }); setDeletingId(null); toast.success("Feedback deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Feedback) {
    setForm({ customerName: row.customerName, subject: row.subject, rating: row.rating != null ? String(row.rating) : "", comments: row.comments ?? "", status: row.status });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Feedback>[] = [
    { accessorKey: "customerName", header: "Customer", cell: ({ row }) => <span className="text-sm font-medium">{row.original.customerName}</span> },
    { accessorKey: "subject", header: "Subject", cell: ({ row }) => <span className="text-sm">{row.original.subject}</span> },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => <span className="text-sm">{row.original.rating != null ? `${row.original.rating}/5` : "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "comments", header: "Comments", cell: ({ row }) => <span className="text-sm">{row.original.comments || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Feedback" subtitle="Review customer and employee feedback."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Feedback</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="feedback"
        title="All feedback entries"
        subtitle="Search, sort, and export feedback entries"
        columns={columns} data={feedback} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No feedback" emptyDescription="Collect and manage customer feedback."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Feedback</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Feedback" : "Create Feedback"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.customerName || !form.subject}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Customer Name</label><input value={form.customerName} onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))} className="input" /></div>
          <div><label className="label">Subject</label><input value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="input" /></div>
          <div><label className="label">Rating</label><input type="number" min={0} max={5} value={form.rating} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="new">New</option><option value="acknowledged">Acknowledged</option><option value="actioned">Actioned</option><option value="resolved">Resolved</option></select></div>
          <div className="col-span-2"><label className="label">Comments</label><textarea value={form.comments} onChange={(e) => setForm((p) => ({ ...p, comments: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
