import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Lead {
  id: string; title: string; value: number; currency: string;
  status: string; source: string | null; assignedTo: string | null;
  expectedCloseDate: string | null;
}

export function LeadsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", value: "", currency: "PGK", status: "new", source: "", assignedTo: "", expectedCloseDate: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["leads"],
    queryFn: async () => { const { data } = await api.get("/leads"); return data.data as Lead[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/leads", { ...d, value: d.value || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leads"] }); setShowForm(false); setForm({ title: "", value: "", currency: "PGK", status: "new", source: "", assignedTo: "", expectedCloseDate: "" }); toast.success("Lead created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/leads/${editingId}`, { ...d, value: d.value || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leads"] }); setShowForm(false); setEditingId(null); setForm({ title: "", value: "", currency: "PGK", status: "new", source: "", assignedTo: "", expectedCloseDate: "" }); toast.success("Lead updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/leads/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leads"] }); setDeletingId(null); toast.success("Lead deleted"); },
    onError: () => toast.error("Failed to delete"),
  });

  const columns: ColumnDef<Lead>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <Link to={`/leads/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.title}</Link> },
    {
      accessorKey: "value",
      header: "Value",
      cell: (info) => {
        const row = info.row.original;
        return <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{Number(row.value).toLocaleString("en-PG", { style: "currency", currency: row.currency })}</span>;
      },
    },
    { accessorKey: "source", header: "Source", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    { accessorKey: "assignedTo", header: "Assigned", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusBadge status={info.getValue<string>()} />,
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

  function handleEdit(row: Lead) {
    setForm({ title: row.title, value: String(row.value ?? ""), currency: row.currency, status: row.status, source: row.source ?? "", assignedTo: row.assignedTo ?? "", expectedCloseDate: row.expectedCloseDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2 title="Leads" subtitle="Create, review, and manage leads."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Lead</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="leads"
            title="All leads"
            subtitle="Search, sort, and export leads"
            columns={columns}
            data={leads}
            searchable={true}
            pageSize={10}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Lead" : "Create Lead"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.title}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Title</label>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Value (PGK)</label>
            <input type="number" value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Source</label>
            <input value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Assigned To</label>
            <input value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Expected Close</label>
            <input type="date" value={form.expectedCloseDate} onChange={(e) => setForm((p) => ({ ...p, expectedCloseDate: e.target.value }))} className="input" />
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
