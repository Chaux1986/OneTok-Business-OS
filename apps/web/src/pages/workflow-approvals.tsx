import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface WorkflowApproval { id: string; entityType: string; requestedBy: string; approverName: string; status: string; priority: string; comments: string | null; dueDate: string | null; }

const emptyForm = { entityType: "", requestedBy: "", approverName: "", status: "pending", priority: "medium", comments: "", dueDate: "" };

export function WorkflowApprovalsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ["workflow-approvals"],
    queryFn: async () => { const { data } = await api.get("/workflow-approvals"); return data.data as WorkflowApproval[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/workflow-approvals", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-approvals"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Approval created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/workflow-approvals/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-approvals"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Approval updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/workflow-approvals/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-approvals"] }); setDeletingId(null); toast.success("Approval deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: WorkflowApproval) {
    setForm({ entityType: row.entityType, requestedBy: row.requestedBy, approverName: row.approverName, status: row.status, priority: row.priority, comments: row.comments ?? "", dueDate: row.dueDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WorkflowApproval>[] = [
    { accessorKey: "entityType", header: "Entity Type", cell: ({ row }) => <span className="text-sm font-medium">{row.original.entityType}</span> },
    { accessorKey: "requestedBy", header: "Requested By", cell: ({ row }) => <span className="text-sm">{row.original.requestedBy}</span> },
    { accessorKey: "approverName", header: "Approver", cell: ({ row }) => <span className="text-sm">{row.original.approverName}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <span className="text-sm capitalize">{row.original.priority}</span> },
    { accessorKey: "dueDate", header: "Due Date", cell: ({ row }) => <span className="text-sm">{row.original.dueDate || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Workflow Approvals" subtitle="Review and action workflow approvals."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Approval</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="workflow-approvals"
        title="All approvals"
        subtitle="Search, sort, and export approvals"
        columns={columns} data={approvals} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No approvals" emptyDescription="Track and manage workflow approvals."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Approval</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Approval" : "Create Approval"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.entityType || !form.approverName}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Entity Type</label><input value={form.entityType} onChange={(e) => setForm((p) => ({ ...p, entityType: e.target.value }))} className="input" /></div>
          <div><label className="label">Requested By</label><input value={form.requestedBy} onChange={(e) => setForm((p) => ({ ...p, requestedBy: e.target.value }))} className="input" /></div>
          <div><label className="label">Approver</label><input value={form.approverName} onChange={(e) => setForm((p) => ({ ...p, approverName: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
          <div><label className="label">Priority</label><select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="select"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
          <div><label className="label">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Comments</label><textarea value={form.comments} onChange={(e) => setForm((p) => ({ ...p, comments: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
