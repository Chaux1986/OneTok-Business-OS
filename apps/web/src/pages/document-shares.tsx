import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface DocumentShare { id: string; documentId: string; folderId: string | null; sharedWith: string; accessLevel: string; }

const emptyForm = { documentId: "", folderId: "", sharedWith: "", accessLevel: "view" };

export function DocumentSharesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: shares = [], isLoading } = useQuery({
    queryKey: ["document-shares"],
    queryFn: async () => { const { data } = await api.get("/document-shares"); return data.data as DocumentShare[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/document-shares", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-shares"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Share created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/document-shares/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-shares"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Share updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/document-shares/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-shares"] }); setDeletingId(null); toast.success("Share deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: DocumentShare) {
    setForm({ documentId: row.documentId, folderId: row.folderId ?? "", sharedWith: row.sharedWith, accessLevel: row.accessLevel });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<DocumentShare>[] = [
    { accessorKey: "documentId", header: "Document", cell: ({ row }) => <span className="text-sm font-medium">{row.original.documentId}</span> },
    { accessorKey: "folderId", header: "Folder", cell: ({ row }) => <span className="text-sm">{row.original.folderId || "—"}</span> },
    { accessorKey: "sharedWith", header: "Shared With", cell: ({ row }) => <span className="text-sm">{row.original.sharedWith}</span> },
    { accessorKey: "accessLevel", header: "Access", cell: ({ row }) => <span className="text-sm capitalize">{row.original.accessLevel}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Document Shares" subtitle="Manage document sharing and access."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Share</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="document-shares"
        title="All shares"
        subtitle="Search, sort, and export shares"
        columns={columns} data={shares} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No shares" emptyDescription="Share documents with your team."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Share</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Share" : "Create Share"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.documentId || !form.sharedWith}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Document ID</label><input value={form.documentId} onChange={(e) => setForm((p) => ({ ...p, documentId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Folder ID</label><input value={form.folderId} onChange={(e) => setForm((p) => ({ ...p, folderId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Shared With</label><input value={form.sharedWith} onChange={(e) => setForm((p) => ({ ...p, sharedWith: e.target.value }))} className="input" /></div>
          <div><label className="label">Access Level</label><select value={form.accessLevel} onChange={(e) => setForm((p) => ({ ...p, accessLevel: e.target.value }))} className="select"><option value="view">View</option><option value="edit">Edit</option></select></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
