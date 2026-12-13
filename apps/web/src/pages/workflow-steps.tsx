import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface WorkflowStep { id: string; workflowId: string; name: string; stepOrder: string; actionType: string | null; config: string | null; isActive: boolean; }

const emptyForm = { workflowId: "", name: "", stepOrder: "", actionType: "", config: "", isActive: true };

export function WorkflowStepsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: steps = [], isLoading } = useQuery({
    queryKey: ["workflow-steps"],
    queryFn: async () => { const { data } = await api.get("/workflow-steps"); return data.data as WorkflowStep[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/workflow-steps", { ...d, stepOrder: Number(d.stepOrder) || 0 }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-steps"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Step created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/workflow-steps/${editingId}`, { ...d, stepOrder: Number(d.stepOrder) || 0 }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-steps"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Step updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/workflow-steps/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-steps"] }); setDeletingId(null); toast.success("Step deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: WorkflowStep) {
    setForm({ workflowId: row.workflowId, name: row.name, stepOrder: row.stepOrder, actionType: row.actionType ?? "", config: row.config ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WorkflowStep>[] = [
    { accessorKey: "workflowId", header: "Workflow", cell: ({ row }) => <span className="text-sm font-medium">{row.original.workflowId}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
    { accessorKey: "stepOrder", header: "Order", cell: ({ row }) => <span className="text-sm font-mono">{row.original.stepOrder}</span> },
    { accessorKey: "actionType", header: "Action", cell: ({ row }) => <span className="text-sm">{row.original.actionType || "—"}</span> },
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
      <PageHeaderV2 title="Workflow Steps" subtitle="Configure the steps in each workflow."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Step</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="workflow-steps"
        title="All steps"
        subtitle="Search, sort, and export steps"
        columns={columns} data={steps} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No steps" emptyDescription="Define the steps in your workflows."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Step</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Step" : "Create Step"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.workflowId || !form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Workflow ID</label><input value={form.workflowId} onChange={(e) => setForm((p) => ({ ...p, workflowId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Step Order</label><input type="number" value={form.stepOrder} onChange={(e) => setForm((p) => ({ ...p, stepOrder: e.target.value }))} className="input" /></div>
          <div><label className="label">Action Type</label><input value={form.actionType} onChange={(e) => setForm((p) => ({ ...p, actionType: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Config</label><textarea value={form.config} onChange={(e) => setForm((p) => ({ ...p, config: e.target.value }))} className="input" rows={2} /></div>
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
