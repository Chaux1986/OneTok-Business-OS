import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProjectMilestone { id: string; name: string; projectId: string; dueDate: string | null; status: string; progress: number; notes: string | null; }
interface Project { id: string; code: string; name: string; }

const emptyForm = { name: "", projectId: "", dueDate: "", status: "pending", progress: "0", notes: "" };

export function ProjectMilestonesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ["project-milestones"],
    queryFn: async () => { const { data } = await api.get("/project-milestones"); return data.data as ProjectMilestone[]; },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/project-milestones", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-milestones"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Milestone created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/project-milestones/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-milestones"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Milestone updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/project-milestones/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-milestones"] }); setDeletingId(null); toast.success("Milestone deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProjectMilestone) {
    setForm({ name: row.name, projectId: row.projectId, dueDate: row.dueDate ?? "", status: row.status, progress: String(row.progress), notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ProjectMilestone>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "projectId", header: "Project", cell: ({ row }) => <span className="text-sm">{projects.find((p) => p.id === row.original.projectId)?.name || "—"}</span> },
    { accessorKey: "dueDate", header: "Due Date", cell: ({ row }) => <span className="text-sm">{row.original.dueDate || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    {
      accessorKey: "progress",
      header: "Progress",
      cell: ({ row }) => (
        <div className="w-20 rounded-full h-2" style={{ backgroundColor: "var(--color-surface-hover)" }}>
          <div className="bg-brand-600 h-2 rounded-full" style={{ width: `${row.original.progress}%` }} />
        </div>
      ),
    },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Project Milestones" subtitle="Track project milestones and delivery."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Milestone</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="project-milestones"
        title="All milestones"
        subtitle="Search, sort, and export milestones"
        columns={columns} data={milestones} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No milestones" emptyDescription="Track key project milestones."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Milestone</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Milestone" : "Create Milestone"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.projectId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Project</label>
            <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} className="select"><option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="pending">Pending</option><option value="in_progress">In Progress</option><option value="completed">Completed</option></select></div>
          <div><label className="label">Progress (%)</label><input type="number" min={0} max={100} value={form.progress} onChange={(e) => setForm((p) => ({ ...p, progress: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
