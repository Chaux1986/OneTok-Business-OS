import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Project {
  id: string; code: string; name: string; status: string;
  budget: string; spent: string; progress: number;
  startDate: string | null; dueDate: string | null;
}

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: "", name: "", description: "", budget: "0", startDate: "", dueDate: "" });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => { const { data } = await api.get("/projects"); return data.data as Project[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/projects", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["projects"] }); setShowForm(false); setEditingId(null); setForm({ code: "", name: "", description: "", budget: "0", startDate: "", dueDate: "" }); toast.success("Project created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/projects/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["projects"] }); setShowForm(false); setEditingId(null); setForm({ code: "", name: "", description: "", budget: "0", startDate: "", dueDate: "" }); toast.success("Project updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["projects"] }); setDeletingId(null); toast.success("Project deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: Project) {
    setForm({ code: row.code, name: row.name, description: "", budget: row.budget, startDate: row.startDate ?? "", dueDate: row.dueDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Project>[] = [
    { accessorKey: "code", header: "Code", cell: (info) => <span className="text-sm font-mono font-medium text-brand-600">{info.getValue<string>()}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <Link to={`/projects/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link> },
    {
      accessorKey: "budget",
      header: "Budget",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "spent",
      header: "Spent",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "progress",
      header: "Progress",
      cell: (info) => (
        <div className="w-20 mx-auto rounded-full h-2" style={{ backgroundColor: "var(--color-surface-hover)" }}>
          <div className="bg-brand-600 h-2 rounded-full" style={{ width: `${info.getValue<number>()}%` }} />
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusBadge status={(info.getValue<string>()).replace("_", " ")} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Projects" subtitle="Create, review, and manage projects."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Project</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="projects"
            title="All projects"
            subtitle="Search, sort, and export projects"
            columns={columns}
            data={projects}
            searchable={true}
            pageSize={10}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Project" : "Create Project"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.code || !form.name}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Budget (PGK)</label>
            <input type="number" value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
