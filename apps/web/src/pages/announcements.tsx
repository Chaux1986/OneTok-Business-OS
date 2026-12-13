import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Announcement { id: string; title: string; body: string | null; audience: string; publishedAt: string | null; }

const emptyForm = { title: "", body: "", audience: "everyone", publishedAt: "" };

export function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => { const { data } = await api.get("/announcements"); return data.data as Announcement[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/announcements", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["announcements"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Announcement created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/announcements/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["announcements"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Announcement updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["announcements"] }); setDeletingId(null); toast.success("Announcement deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Announcement) {
    setForm({ title: row.title, body: row.body ?? "", audience: row.audience, publishedAt: row.publishedAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Announcement>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "audience", header: "Audience", cell: ({ row }) => <span className="text-sm capitalize">{row.original.audience}</span> },
    { accessorKey: "publishedAt", header: "Published At", cell: ({ row }) => <span className="text-sm">{row.original.publishedAt ? new Date(row.original.publishedAt).toLocaleString() : "—"}</span> },
    { accessorKey: "body", header: "Body", cell: ({ row }) => <span className="text-sm">{row.original.body || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Announcements" subtitle="Publish and manage company announcements."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Announcement</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="announcements"
        title="All announcements"
        subtitle="Search, sort, and export announcements"
        columns={columns} data={announcements} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No announcements" emptyDescription="Publish announcements to your audience."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Announcement</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Announcement" : "Create Announcement"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.title}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Title</label><input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Audience</label><select value={form.audience} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))} className="select"><option value="everyone">Everyone</option><option value="employees">Employees</option><option value="customers">Customers</option></select></div>
          <div className="col-span-2"><label className="label">Published At</label><input type="datetime-local" value={form.publishedAt} onChange={(e) => setForm((p) => ({ ...p, publishedAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Body</label><textarea value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} className="input" rows={4} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
