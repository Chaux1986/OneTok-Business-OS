import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface WorkflowTrigger { id: string; eventType: string; workflowId: string; config: string | null; isActive: boolean; }

const emptyForm = { eventType: "", workflowId: "", config: "", isActive: true };

export function WorkflowTriggersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: triggers = [], isLoading } = useQuery({
    queryKey: ["workflow-triggers"],
    queryFn: async () => { const { data } = await api.get("/workflow-triggers"); return data.data as WorkflowTrigger[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/workflow-triggers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-triggers"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Trigger created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/workflow-triggers/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-triggers"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Trigger updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/workflow-triggers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflow-triggers"] }); setDeletingId(null); toast.success("Trigger deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: WorkflowTrigger) {
    setForm({ eventType: row.eventType, workflowId: row.workflowId, config: row.config ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WorkflowTrigger>[] = [
    { accessorKey: "eventType", header: "Event Type", cell: ({ row }) => <span className="text-sm font-medium">{row.original.eventType}</span> },
    { accessorKey: "workflowId", header: "Workflow", cell: ({ row }) => <span className="text-sm">{row.original.workflowId}</span> },
    { accessorKey: "config", header: "Config", cell: ({ row }) => <span className="text-sm">{row.original.config || "—"}</span> },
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
      <PageHeaderV2 title="Workflow Triggers" subtitle="Configure what starts each workflow."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Trigger</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="workflow-triggers"
        title="All triggers"
        subtitle="Search, sort, and export triggers"
        columns={columns} data={triggers} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No triggers" emptyDescription="Start workflows automatically when events occur."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Trigger</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Trigger" : "Create Trigger"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.eventType || !form.workflowId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Event Type</label><input value={form.eventType} onChange={(e) => setForm((p) => ({ ...p, eventType: e.target.value }))} className="input" /></div>
          <div><label className="label">Workflow ID</label><input value={form.workflowId} onChange={(e) => setForm((p) => ({ ...p, workflowId: e.target.value }))} className="input" /></div>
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
