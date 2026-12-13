import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface AccessRequest { id: string; requesterName: string; resource: string; reason: string | null; status: string; }

const emptyForm = { requesterName: "", resource: "", reason: "", status: "pending" };

export function AccessRequestsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["access-requests"],
    queryFn: async () => { const { data } = await api.get("/access-requests"); return data.data as AccessRequest[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/access-requests", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["access-requests"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Access request created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/access-requests/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["access-requests"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Access request updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/access-requests/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["access-requests"] }); setDeletingId(null); toast.success("Access request deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: AccessRequest) {
    setForm({ requesterName: row.requesterName, resource: row.resource, reason: row.reason ?? "", status: row.status });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<AccessRequest>[] = [
    { accessorKey: "requesterName", header: "Requester", cell: ({ row }) => <span className="text-sm font-medium">{row.original.requesterName}</span> },
    { accessorKey: "resource", header: "Resource", cell: ({ row }) => <span className="text-sm">{row.original.resource}</span> },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <span className="text-sm">{row.original.reason || "—"}</span> },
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
      <PageHeaderV2 title="Access Requests" subtitle="Review and action access requests from users."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Request</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="access-requests"
        title="All requests"
        subtitle="Search, sort, and export requests"
        columns={columns} data={requests} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No access requests" emptyDescription="Track requests for resource access."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Request</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Access Request" : "Create Access Request"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.requesterName || !form.resource}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Requester Name</label><input value={form.requesterName} onChange={(e) => setForm((p) => ({ ...p, requesterName: e.target.value }))} className="input" /></div>
          <div><label className="label">Resource</label><input value={form.resource} onChange={(e) => setForm((p) => ({ ...p, resource: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
          <div className="col-span-2"><label className="label">Reason</label><textarea value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
