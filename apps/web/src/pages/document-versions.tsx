import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface DocumentVersion { id: string; documentId: string; versionNumber: string; storageKey: string | null; fileSize: string | null; uploadedBy: string | null; notes: string | null; }

const emptyForm = { documentId: "", versionNumber: "", storageKey: "", fileSize: "", uploadedBy: "", notes: "" };

export function DocumentVersionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: versions = [], isLoading } = useQuery({
    queryKey: ["document-versions"],
    queryFn: async () => { const { data } = await api.get("/document-versions"); return data.data as DocumentVersion[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/document-versions", { ...d, versionNumber: Number(d.versionNumber) || 0, fileSize: d.fileSize ? Number(d.fileSize) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-versions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Version created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/document-versions/${editingId}`, { ...d, versionNumber: Number(d.versionNumber) || 0, fileSize: d.fileSize ? Number(d.fileSize) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-versions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Version updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/document-versions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["document-versions"] }); setDeletingId(null); toast.success("Version deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: DocumentVersion) {
    setForm({ documentId: row.documentId, versionNumber: row.versionNumber, storageKey: row.storageKey ?? "", fileSize: row.fileSize ?? "", uploadedBy: row.uploadedBy ?? "", notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<DocumentVersion>[] = [
    { accessorKey: "documentId", header: "Document", cell: ({ row }) => <span className="text-sm font-medium">{row.original.documentId}</span> },
    { accessorKey: "versionNumber", header: "Version", cell: ({ row }) => <span className="text-sm font-mono">v{row.original.versionNumber}</span> },
    { accessorKey: "storageKey", header: "Storage Key", cell: ({ row }) => <span className="text-sm font-mono">{row.original.storageKey || "—"}</span> },
    { accessorKey: "fileSize", header: "Size", cell: ({ row }) => <span className="text-sm font-mono">{row.original.fileSize ? Number(row.original.fileSize).toLocaleString() : "—"}</span> },
    { accessorKey: "uploadedBy", header: "Uploaded By", cell: ({ row }) => <span className="text-sm">{row.original.uploadedBy || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Document Versions" subtitle="Review version history for workspace documents."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Version</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="document-versions"
        title="All versions"
        subtitle="Search, sort, and export versions"
        columns={columns} data={versions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No versions" emptyDescription="Track history of your documents."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Version</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Version" : "Create Version"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.documentId || !form.versionNumber}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Document ID</label><input value={form.documentId} onChange={(e) => setForm((p) => ({ ...p, documentId: e.target.value }))} className="input" /></div>
          <div><label className="label">Version Number</label><input type="number" value={form.versionNumber} onChange={(e) => setForm((p) => ({ ...p, versionNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">File Size</label><input type="number" value={form.fileSize} onChange={(e) => setForm((p) => ({ ...p, fileSize: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Storage Key</label><input value={form.storageKey} onChange={(e) => setForm((p) => ({ ...p, storageKey: e.target.value }))} className="input font-mono" /></div>
          <div className="col-span-2"><label className="label">Uploaded By</label><input value={form.uploadedBy} onChange={(e) => setForm((p) => ({ ...p, uploadedBy: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
