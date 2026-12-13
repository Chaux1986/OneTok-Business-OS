import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface DocumentFolder { id: string; name: string; parentId: string | null; description: string | null; }

const emptyForm = { name: "", parentId: "", description: "" };

export function DocumentFoldersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: folders = [], isLoading } = useQuery({
    queryKey: ["document-folders"],
    queryFn: async () => { const { data } = await api.get("/document-folders"); return data.data as DocumentFolder[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/document-folders", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-folders"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Folder created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/document-folders/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-folders"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Folder updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/document-folders/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-folders"] }); setDeletingId(null); toast.success("Folder deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: DocumentFolder) {
    setForm({ name: row.name, parentId: row.parentId ?? "", description: row.description ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<DocumentFolder>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "parentId", header: "Parent", cell: ({ row }) => <span className="text-sm">{folders.find((f) => f.id === row.original.parentId)?.name || "—"}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Document Folders" subtitle="Organise documents into folders."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Folder</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="document-folders"
        title="All folders"
        subtitle="Search, sort, and export folders"
        columns={columns} data={folders} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No folders" emptyDescription="Organize your documents into folders."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Folder</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Folder" : "Create Folder"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Parent Folder</label><input value={form.parentId} onChange={(e) => setForm((p) => ({ ...p, parentId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
