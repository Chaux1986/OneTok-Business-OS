import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProjectTimesheet { id: string; employeeName: string; projectId: string; taskDescription: string; date: string | null; hours: string; status: string; notes: string | null; }
interface Project { id: string; code: string; name: string; }

const emptyForm = { employeeName: "", projectId: "", taskDescription: "", date: "", hours: "", status: "draft", notes: "" };

export function ProjectTimesheetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: timesheets = [], isLoading } = useQuery({
    queryKey: ["project-timesheets"],
    queryFn: async () => { const { data } = await api.get("/project-timesheets"); return data.data as ProjectTimesheet[]; },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/project-timesheets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-timesheets"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Timesheet created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/project-timesheets/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-timesheets"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Timesheet updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/project-timesheets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-timesheets"] }); setDeletingId(null); toast.success("Timesheet deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProjectTimesheet) {
    setForm({ employeeName: row.employeeName, projectId: row.projectId, taskDescription: row.taskDescription, date: row.date ?? "", hours: row.hours, status: row.status, notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ProjectTimesheet>[] = [
    { accessorKey: "employeeName", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{row.original.employeeName}</span> },
    { accessorKey: "projectId", header: "Project", cell: ({ row }) => <span className="text-sm">{projects.find((p) => p.id === row.original.projectId)?.name || "—"}</span> },
    { accessorKey: "taskDescription", header: "Task", cell: ({ row }) => <span className="text-sm">{row.original.taskDescription || "—"}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.date || "—"}</span> },
    { accessorKey: "hours", header: "Hours", cell: ({ row }) => <span className="text-sm font-mono">{row.original.hours}</span> },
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
      <PageHeaderV2 title="Project Timesheets" subtitle="Review time logged against projects."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Timesheet</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="project-timesheets"
        title="All timesheets"
        subtitle="Search, sort, and export timesheets"
        columns={columns} data={timesheets} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No timesheets" emptyDescription="Track time logged against projects."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Timesheet</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Timesheet" : "Create Timesheet"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.employeeName || !form.projectId || !form.taskDescription}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Project</label>
            <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} className="select"><option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div><label className="label">Employee Name</label><input value={form.employeeName} onChange={(e) => setForm((p) => ({ ...p, employeeName: e.target.value }))} className="input" /></div>
          <div><label className="label">Hours</label><input type="number" step="0.25" min={0} value={form.hours} onChange={(e) => setForm((p) => ({ ...p, hours: e.target.value }))} className="input" /></div>
          <div><label className="label">Date</label><input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
          <div className="col-span-2"><label className="label">Task Description</label><textarea value={form.taskDescription} onChange={(e) => setForm((p) => ({ ...p, taskDescription: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
