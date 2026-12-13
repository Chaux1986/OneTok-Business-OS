import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface DocumentTag { id: string; name: string; color: string | null; isActive: boolean; }

const emptyForm = { name: "", color: "", isActive: true };

export function DocumentTagsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ["document-tags"],
    queryFn: async () => { const { data } = await api.get("/document-tags"); return data.data as DocumentTag[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/document-tags", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-tags"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Tag created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/document-tags/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-tags"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Tag updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/document-tags/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-tags"] }); setDeletingId(null); toast.success("Tag deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: DocumentTag) {
    setForm({ name: row.name, color: row.color ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<DocumentTag>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "color", header: "Color", cell: ({ row }) => (
      <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: row.original.color || "#cbd5e1" }} /><span className="text-sm">{row.original.color || "—"}</span></span>
    )},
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
      <PageHeaderV2 title="Document Tags" subtitle="Manage tags used to classify documents."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Tag</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="document-tags"
        title="All tags"
        subtitle="Search, sort, and export tags"
        columns={columns} data={tags} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No tags" emptyDescription="Create tags to categorize your documents."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Tag</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Tag" : "Create Tag"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Color</label><input value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))} className="input" placeholder="#2563eb" /></div>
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
