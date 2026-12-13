import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface ScheduledTask { id: string; name: string; taskType: string; cronExpression: string | null; status: string; isActive: boolean; lastRunAt: string | null; }

const emptyForm = { name: "", taskType: "", cronExpression: "", status: "active", isActive: true, lastRunAt: "" };

export function ScheduledTasksPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["scheduled-tasks"],
    queryFn: async () => { const { data } = await api.get("/scheduled-tasks"); return data.data as ScheduledTask[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/scheduled-tasks", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["scheduled-tasks"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Task created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/scheduled-tasks/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["scheduled-tasks"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Task updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/scheduled-tasks/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["scheduled-tasks"] }); setDeletingId(null); toast.success("Task deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ScheduledTask) {
    setForm({ name: row.name, taskType: row.taskType, cronExpression: row.cronExpression ?? "", status: row.status, isActive: row.isActive, lastRunAt: row.lastRunAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ScheduledTask>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "taskType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.taskType}</span> },
    { accessorKey: "cronExpression", header: "Cron", cell: ({ row }) => <span className="text-sm font-mono">{row.original.cronExpression || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "lastRunAt", header: "Last Run", cell: ({ row }) => <span className="text-sm">{row.original.lastRunAt ? new Date(row.original.lastRunAt).toLocaleString() : "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Scheduled Tasks" subtitle="Manage recurring scheduled tasks and jobs."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Task</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="scheduled-tasks"
        title="All tasks"
        subtitle="Search, sort, and export tasks"
        columns={columns} data={tasks} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No tasks" emptyDescription="Schedule recurring jobs and automations."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Task</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Task" : "Create Task"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.taskType}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Task Type</label><input value={form.taskType} onChange={(e) => setForm((p) => ({ ...p, taskType: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Cron Expression</label><input value={form.cronExpression} onChange={(e) => setForm((p) => ({ ...p, cronExpression: e.target.value }))} className="input" placeholder="0 0 * * *" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="active">Active</option><option value="paused">Paused</option><option value="error">Error</option></select></div>
          <div><label className="label">Last Run</label><input type="datetime-local" value={form.lastRunAt} onChange={(e) => setForm((p) => ({ ...p, lastRunAt: e.target.value }))} className="input" /></div>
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
