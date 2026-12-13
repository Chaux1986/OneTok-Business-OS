import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProjectBudget { id: string; category: string; projectId: string; plannedAmount: string; actualAmount: string; currency: string; fiscalYear: string; notes: string | null; }
interface Project { id: string; code: string; name: string; }

const emptyForm = { category: "", projectId: "", plannedAmount: "0", actualAmount: "0", currency: "PGK", fiscalYear: "", notes: "" };

export function ProjectBudgetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ["project-budgets"],
    queryFn: async () => { const { data } = await api.get("/project-budgets"); return data.data as ProjectBudget[]; },
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/project-budgets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-budgets"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Budget created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/project-budgets/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-budgets"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Budget updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/project-budgets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project-budgets"] }); setDeletingId(null); toast.success("Budget deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProjectBudget) {
    setForm({ category: row.category, projectId: row.projectId, plannedAmount: row.plannedAmount, actualAmount: row.actualAmount, currency: row.currency || "PGK", fiscalYear: row.fiscalYear ?? "", notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const fmt = (n: string, currency: string) => Number(n || "0").toLocaleString("en-PG", { style: "currency", currency: currency || "PGK" });

  const columns: ColumnDef<ProjectBudget>[] = [
    { accessorKey: "projectId", header: "Project", cell: ({ row }) => <span className="text-sm font-medium">{projects.find((p) => p.id === row.original.projectId)?.name || "—"}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm capitalize">{row.original.category || "—"}</span> },
    { accessorKey: "plannedAmount", header: "Planned", cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.plannedAmount, row.original.currency)}</span> },
    { accessorKey: "actualAmount", header: "Actual", cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.actualAmount, row.original.currency)}</span> },
    { accessorKey: "currency", header: "Currency", cell: ({ row }) => <span className="text-sm font-mono">{row.original.currency || "PGK"}</span> },
    { accessorKey: "fiscalYear", header: "Fiscal Year", cell: ({ row }) => <span className="text-sm">{row.original.fiscalYear || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Project Budgets" subtitle="Track project budgets and spend."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Budget</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="project-budgets"
        title="All budgets"
        subtitle="Search, sort, and export budgets"
        columns={columns} data={budgets} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No budgets" emptyDescription="Plan and track project budgets."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Budget</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Budget" : "Create Budget"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.category || !form.projectId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Project</label>
            <select value={form.projectId} onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))} className="select"><option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div><label className="label">Category</label><select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="select"><option value="">Select category</option><option value="labor">Labor</option><option value="materials">Materials</option><option value="equipment">Equipment</option><option value="subcontractor">Subcontractor</option><option value="travel">Travel</option><option value="administrative">Administrative</option><option value="contingency">Contingency</option><option value="other">Other</option></select></div>
          <div><label className="label">Planned Amount</label><input type="number" step="0.01" value={form.plannedAmount} onChange={(e) => setForm((p) => ({ ...p, plannedAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">Actual Amount</label><input type="number" step="0.01" value={form.actualAmount} onChange={(e) => setForm((p) => ({ ...p, actualAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">Currency</label><select value={form.currency} onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))} className="select"><option value="PGK">PGK</option><option value="AUD">AUD</option><option value="USD">USD</option></select></div>
          <div><label className="label">Fiscal Year</label><input type="number" value={form.fiscalYear} onChange={(e) => setForm((p) => ({ ...p, fiscalYear: e.target.value }))} className="input" placeholder="2026" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
