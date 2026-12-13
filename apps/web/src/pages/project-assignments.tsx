import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProjectAssignment { id: string; employeeName: string; role: string; projectId: string; allocation: number; startDate: string | null; endDate: string | null; notes: string | null; }
interface Project { id: string; code: string; name: string; }

const emptyForm = { employeeName: "", role: "", projectId: "", allocation: "0", startDate: "", endDate: "", notes: "" };

export function ProjectAssignmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ["project-assignments"],
    queryFn: async () => { const { data } = await api.get("/project-assignments"); return data.data as ProjectAssignment[]; },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/project-assignments", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-assignments"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Assignment created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/project-assignments/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-assignments"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Assignment updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/project-assignments/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-assignments"] }); setDeletingId(null); toast.success("Assignment deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProjectAssignment) {
    setForm({ employeeName: row.employeeName, role: row.role, projectId: row.projectId, allocation: String(row.allocation), startDate: row.startDate ?? "", endDate: row.endDate ?? "", notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ProjectAssignment>[] = [
    { accessorKey: "employeeName", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{row.original.employeeName}</span> },
    { accessorKey: "projectId", header: "Project", cell: ({ row }) => <span className="text-sm">{projects.find((p) => p.id === row.original.projectId)?.name || "—"}</span> },
    { accessorKey: "role", header: "Role", cell: ({ row }) => <span className="text-sm capitalize">{row.original.role || "—"}</span> },
    { accessorKey: "allocation", header: "Allocation", cell: ({ row }) => <span className="text-sm font-mono">{row.original.allocation}%</span> },
    { accessorKey: "startDate", header: "Start", cell: ({ row }) => <span className="text-sm">{row.original.startDate || "—"}</span> },
    { accessorKey: "endDate", header: "End", cell: ({ row }) => <span className="text-sm">{row.original.endDate || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Project Assignments" subtitle="Manage project team assignments."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Assignment</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="project-assignments"
        title="All assignments"
        subtitle="Search, sort, and export assignments"
        columns={columns} data={assignments} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No assignments" emptyDescription="Assign team members to projects."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Assignment</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Assignment" : "Create Assignment"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.employeeName || !form.projectId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Project</label>
            <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} className="select"><option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div><label className="label">Employee Name</label><input value={form.employeeName} onChange={(e) => setForm((p) => ({ ...p, employeeName: e.target.value }))} className="input" /></div>
          <div><label className="label">Role</label><input value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} className="input" /></div>
          <div><label className="label">Allocation (%)</label><input type="number" min={0} max={100} value={form.allocation} onChange={(e) => setForm((p) => ({ ...p, allocation: e.target.value }))} className="input" /></div>
          <div><label className="label">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" /></div>
          <div><label className="label">End Date</label><input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
