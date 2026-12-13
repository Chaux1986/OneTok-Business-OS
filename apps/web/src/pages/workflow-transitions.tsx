import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface WorkflowTransition { id: string; workflowId: string; fromStepId: string | null; toStepId: string | null; condition: string | null; }

const emptyForm = { workflowId: "", fromStepId: "", toStepId: "", condition: "" };

export function WorkflowTransitionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: transitions = [], isLoading } = useQuery({
    queryKey: ["workflow-transitions"],
    queryFn: async () => { const { data } = await api.get("/workflow-transitions"); return data.data as WorkflowTransition[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/workflow-transitions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-transitions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Transition created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/workflow-transitions/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-transitions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Transition updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/workflow-transitions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-transitions"] }); setDeletingId(null); toast.success("Transition deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: WorkflowTransition) {
    setForm({ workflowId: row.workflowId, fromStepId: row.fromStepId ?? "", toStepId: row.toStepId ?? "", condition: row.condition ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WorkflowTransition>[] = [
    { accessorKey: "workflowId", header: "Workflow", cell: ({ row }) => <span className="text-sm font-medium">{row.original.workflowId}</span> },
    { accessorKey: "fromStepId", header: "From Step", cell: ({ row }) => <span className="text-sm">{row.original.fromStepId || "—"}</span> },
    { accessorKey: "toStepId", header: "To Step", cell: ({ row }) => <span className="text-sm">{row.original.toStepId || "—"}</span> },
    { accessorKey: "condition", header: "Condition", cell: ({ row }) => <span className="text-sm">{row.original.condition || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Workflow Transitions" subtitle="Configure transitions between workflow steps."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Transition</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="workflow-transitions"
        title="All transitions"
        subtitle="Search, sort, and export transitions"
        columns={columns} data={transitions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No transitions" emptyDescription="Define how workflow steps connect."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Transition</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Transition" : "Create Transition"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.workflowId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Workflow ID</label><input value={form.workflowId} onChange={(e) => setForm((p) => ({ ...p, workflowId: e.target.value }))} className="input" /></div>
          <div><label className="label">From Step ID</label><input value={form.fromStepId} onChange={(e) => setForm((p) => ({ ...p, fromStepId: e.target.value }))} className="input" /></div>
          <div><label className="label">To Step ID</label><input value={form.toStepId} onChange={(e) => setForm((p) => ({ ...p, toStepId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Condition</label><textarea value={form.condition} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
