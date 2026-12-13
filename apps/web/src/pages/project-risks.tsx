import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProjectRisk { id: string; name: string; projectId: string; impact: string; probability: string; status: string; mitigationPlan: string | null; owner: string | null; dueDate: string | null; }
interface Project { id: string; code: string; name: string; }

const emptyForm = { name: "", projectId: "", impact: "low", probability: "low", status: "open", mitigationPlan: "", owner: "", dueDate: "" };

export function ProjectRisksPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: risks = [], isLoading } = useQuery({
    queryKey: ["project-risks"],
    queryFn: async () => { const { data } = await api.get("/project-risks"); return data.data as ProjectRisk[]; },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/project-risks", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-risks"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Risk created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/project-risks/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-risks"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Risk updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/project-risks/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-risks"] }); setDeletingId(null); toast.success("Risk deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProjectRisk) {
    setForm({ name: row.name, projectId: row.projectId, impact: row.impact, probability: row.probability, status: row.status, mitigationPlan: row.mitigationPlan ?? "", owner: row.owner ?? "", dueDate: row.dueDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<ProjectRisk>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "projectId", header: "Project", cell: ({ row }) => <span className="text-sm">{projects.find((p) => p.id === row.original.projectId)?.name || "—"}</span> },
    { accessorKey: "impact", header: "Impact", cell: ({ row }) => <span className="text-sm capitalize">{row.original.impact}</span> },
    { accessorKey: "probability", header: "Probability", cell: ({ row }) => <span className="text-sm capitalize">{row.original.probability}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "owner", header: "Owner", cell: ({ row }) => <span className="text-sm">{row.original.owner || "—"}</span> },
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
      <PageHeaderV2 title="Project Risks" subtitle="Track project risks, severity, and mitigation."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Risk</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="project-risks"
        title="All risks"
        subtitle="Search, sort, and export risks"
        columns={columns} data={risks} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No risks" emptyDescription="Register and track project risks."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Risk</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Risk" : "Create Risk"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.projectId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Project</label>
            <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} className="select"><option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Impact</label><select value={form.impact} onChange={(e) => setForm((p) => ({ ...p, impact: e.target.value }))} className="select"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
          <div><label className="label">Probability</label><select value={form.probability} onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))} className="select"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="open">Open</option><option value="mitigated">Mitigated</option><option value="closed">Closed</option></select></div>
          <div><label className="label">Owner</label><input value={form.owner} onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value }))} className="input" /></div>
          <div><label className="label">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Mitigation Plan</label><textarea value={form.mitigationPlan} onChange={(e) => setForm((p) => ({ ...p, mitigationPlan: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
