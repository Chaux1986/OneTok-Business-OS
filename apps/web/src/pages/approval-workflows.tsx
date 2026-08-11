import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Workflow { id: string; name: string; description: string | null; documentType: string; status: string; steps: { stepOrder: number; approverType: string; approverId: string }[]; }
interface ApprovalRequest { id: string; workflowId: string; documentType: string; documentId: string; status: string; currentStep: number; actions: { stepOrder: number; action: string; comment: string | null; actionedBy: string }[]; }

export function ApprovalWorkflowsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"workflows" | "pending">("workflows");
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", documentType: "bills", steps: [{ stepOrder: 1, approverType: "role", approverId: "" }] });
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionRequestId, setActionRequestId] = useState<string | null>(null);
  const [actionForm, setActionForm] = useState({ action: "approved" as "approved" | "rejected", comment: "" });

  const { data: workflows = [], isLoading: wfLoading } = useQuery({
    queryKey: ["approval-workflows"],
    queryFn: async () => { const { data } = await api.get("/approval-workflows/workflows"); return data.data as Workflow[]; },
  });

  const { data: pendingRequests = [], isLoading: reqLoading } = useQuery({
    queryKey: ["approval-requests", "pending"],
    queryFn: async () => { const { data } = await api.get("/approval-workflows/requests?pendingOnly=true"); return data.data as ApprovalRequest[]; },
  });

  const { data: allRequests = [], isLoading: allReqLoading } = useQuery({
    queryKey: ["approval-requests", "all"],
    queryFn: async () => { const { data } = await api.get("/approval-workflows/requests"); return data.data as ApprovalRequest[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/approval-workflows/workflows", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["approval-workflows"] }); setShowForm(false); toast.success("Workflow created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/approval-workflows/workflows/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["approval-workflows"] }); setDeletingId(null); toast.success("Workflow deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const actionMutation = useMutation({
    mutationFn: async (d: { requestId: string; action: string; comment?: string }) => api.post(`/approval-workflows/requests/${d.requestId}/action`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["approval-requests"] }); setShowActionModal(false); toast.success("Action recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addStep = () => setForm((p) => ({ ...p, steps: [...p.steps, { stepOrder: p.steps.length + 1, approverType: "role", approverId: "" }] }));

  const wfColumns: ColumnDef<Workflow>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "documentType", header: "Document", cell: ({ row }) => <span className="text-sm">{row.original.documentType}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "steps", header: "Steps", cell: ({ row }) => <span className="text-sm">{row.original.steps?.length ?? 0}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  const reqColumns: ColumnDef<ApprovalRequest>[] = [
    { accessorKey: "documentType", header: "Document", cell: ({ row }) => <span className="text-sm font-medium">{row.original.documentType}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "currentStep", header: "Step", cell: ({ row }) => <span className="text-sm">{row.original.currentStep}</span> },
    { id: "actions", header: "", cell: ({ row }) => row.original.status === "pending" ? (
      <button className="text-xs text-brand-600 hover:underline" onClick={() => { setActionRequestId(row.original.id); setShowActionModal(true); }}>Review</button>
    ) : null},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Approval Workflows" subtitle="Manage approval rules and review pending requests"
        actions={tab === "workflows" ? <button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Workflow</button> : undefined}
      />

      <div className="flex gap-4 mb-4">
        <button className={`text-sm font-medium pb-1 border-b-2 ${tab === "workflows" ? "text-brand-600 border-brand-600" : "text-muted border-transparent"}`} onClick={() => setTab("workflows")}>Workflows</button>
        <button className={`text-sm font-medium pb-1 border-b-2 ${tab === "pending" ? "text-brand-600 border-brand-600" : "text-muted border-transparent"}`} onClick={() => setTab("pending")}>Pending Approvals</button>
      </div>

      {tab === "workflows" && (
        <div className="card">
          <AdvancedDataTable columns={wfColumns} data={workflows} isLoading={wfLoading} searchable pageSize={10}
            emptyTitle="No workflows" emptyDescription="Create an approval workflow to automate document approvals." />
        </div>
      )}

      {tab === "pending" && (
        <div className="card">
          <AdvancedDataTable columns={reqColumns} data={allRequests} isLoading={allReqLoading} searchable pageSize={10}
            emptyTitle="No approval requests" emptyDescription="Pending approval requests will appear here." />
        </div>
      )}

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Approval Workflow" size="lg"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.documentType}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. Bill Approval" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Document Type</label><select value={form.documentType} onChange={(e) => setForm((p) => ({ ...p, documentType: e.target.value }))} className="input"><option value="bills">Bills</option><option value="purchase_orders">Purchase Orders</option><option value="vendor_credits">Vendor Credits</option></select></div>
          <div className="col-span-2">
            <div className="flex items-center justify-between mb-2"><label className="label mb-0">Approval Steps</label><button className="text-xs text-brand-600 hover:underline" onClick={addStep}>+ Add Step</button></div>
            {form.steps.map((step, i) => (
              <div key={i} className="flex gap-2 mb-2 items-start">
                <span className="text-sm mt-2 w-8">Step {i + 1}</span>
                <select value={step.approverType} onChange={(e) => { const s = [...form.steps]; s[i] = { ...s[i], approverType: e.target.value }; setForm((p) => ({ ...p, steps: s })); }} className="input w-24"><option value="role">Role</option><option value="user">User</option></select>
                <input value={step.approverId} onChange={(e) => { const s = [...form.steps]; s[i] = { ...s[i], approverId: e.target.value }; setForm((p) => ({ ...p, steps: s })); }} className="input flex-1" placeholder="Approver ID" />
              </div>
            ))}
          </div>
        </div>
      </ModalV2>

      <ModalV2 open={showActionModal} onClose={() => setShowActionModal(false)} title="Review Request" size="md"
        footer={<><button className="btn-secondary" onClick={() => setShowActionModal(false)}>Cancel</button><button className="btn-primary" onClick={() => actionRequestId && actionMutation.mutate({ requestId: actionRequestId, ...actionForm })}>Submit</button></>}
      >
        <div className="grid gap-4">
          <div><label className="label">Action</label><select value={actionForm.action} onChange={(e) => setActionForm((p) => ({ ...p, action: e.target.value as "approved" | "rejected" }))} className="input"><option value="approved">Approve</option><option value="rejected">Reject</option></select></div>
          <div><label className="label">Comment</label><textarea value={actionForm.comment} onChange={(e) => setActionForm((p) => ({ ...p, comment: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this workflow? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
