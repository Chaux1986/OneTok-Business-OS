import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Document { id: string; name: string; folderId: string | null; description: string | null; fileType: string | null; fileSize: string | null; uploadedBy: string | null; isArchived: boolean; }

const emptyForm = { name: "", folderId: "", description: "", fileType: "", fileSize: "", uploadedBy: "", isArchived: false };

export function DocumentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => { const { data } = await api.get("/documents"); return data.data as Document[]; },
  });

  const { data: folders = [] } = useQuery({
    queryKey: ["document-folders"],
    queryFn: async () => { const { data } = await api.get("/document-folders"); return data.data as { id: string; name: string }[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/documents", { ...d, fileSize: d.fileSize ? Number(d.fileSize) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["documents"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Document created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/documents/${editingId}`, { ...d, fileSize: d.fileSize ? Number(d.fileSize) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["documents"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Document updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["documents"] }); setDeletingId(null); toast.success("Document deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Document) {
    setForm({ name: row.name, folderId: row.folderId ?? "", description: row.description ?? "", fileType: row.fileType ?? "", fileSize: row.fileSize ?? "", uploadedBy: row.uploadedBy ?? "", isArchived: row.isArchived });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Document>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "folderId", header: "Folder", cell: ({ row }) => <span className="text-sm">{folders.find((f) => f.id === row.original.folderId)?.name || "—"}</span> },
    { accessorKey: "fileType", header: "Type", cell: ({ row }) => <span className="text-sm">{row.original.fileType || "—"}</span> },
    { accessorKey: "fileSize", header: "Size", cell: ({ row }) => <span className="text-sm font-mono">{row.original.fileSize ? Number(row.original.fileSize).toLocaleString() : "—"}</span> },
    { accessorKey: "uploadedBy", header: "Uploaded By", cell: ({ row }) => <span className="text-sm">{row.original.uploadedBy || "—"}</span> },
    { accessorKey: "isArchived", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isArchived ? "archived" : "active"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Documents" subtitle="Store, organise, and share workspace documents."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Document</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="documents"
        title="All documents"
        subtitle="Search, sort, and export documents"
        columns={columns} data={documents} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No documents" emptyDescription="Manage and organize your documents."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Document</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Document" : "Create Document"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Folder</label><input value={form.folderId} onChange={(e) => setForm((p) => ({ ...p, folderId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">File Type</label><input value={form.fileType} onChange={(e) => setForm((p) => ({ ...p, fileType: e.target.value }))} className="input" /></div>
          <div><label className="label">File Size</label><input type="number" value={form.fileSize} onChange={(e) => setForm((p) => ({ ...p, fileSize: e.target.value }))} className="input" /></div>
          <div><label className="label">Uploaded By</label><input value={form.uploadedBy} onChange={(e) => setForm((p) => ({ ...p, uploadedBy: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Archived</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isArchived} onChange={(e) => setForm((p) => ({ ...p, isArchived: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isArchived ? "Archived" : "Active"}</span></label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
