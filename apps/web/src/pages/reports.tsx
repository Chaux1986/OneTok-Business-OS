import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Report { id: string; name: string; description: string | null; reportType: string; config: string | null; createdBy: string | null; isActive: boolean; }

const emptyForm = { name: "", description: "", reportType: "", config: "", createdBy: "", isActive: true };

export function ReportsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => { const { data } = await api.get("/reports"); return data.data as Report[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/reports", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reports"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Report created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/reports/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reports"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Report updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/reports/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reports"] }); setDeletingId(null); toast.success("Report deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Report) {
    setForm({ name: row.name, description: row.description ?? "", reportType: row.reportType, config: row.config ?? "", createdBy: row.createdBy ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Report>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "reportType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.reportType.replace(/_/g, " ")}</span> },
    { accessorKey: "createdBy", header: "Created By", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.createdBy || "—"}</span> },
    { accessorKey: "config", header: "Config", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.config || "—"}</span> },
    { accessorKey: "isActive", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  const activeCount = reports.filter((r) => r.isActive).length;
  const typeCount = new Set(reports.map((r) => r.reportType)).size;

  return (
    <div className="page-container">
      <PageHeaderV2 title="Reports" subtitle="Build and manage saved reports across the business."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Report</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total reports", value: String(reports.length), note: "Saved reports", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "Available to run", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Report types", value: String(typeCount), note: "Distinct types", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Inactive", value: String(reports.length - activeCount), note: "Disabled reports", tone: "text-slate-500 dark:text-slate-400" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable columns={columns} data={reports} isLoading={isLoading} searchable={true} pageSize={10}
        exportable={true}
        exportFilename="reports"
        title="All reports"
        subtitle="Search and manage saved reports"
        emptyTitle="No reports" emptyDescription="Create and manage generated reports."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Report</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Report" : "Create Report"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.reportType}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Report Type</label><input value={form.reportType} onChange={(e) => setForm((p) => ({ ...p, reportType: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Created By</label><input value={form.createdBy} onChange={(e) => setForm((p) => ({ ...p, createdBy: e.target.value }))} className="input" /></div>
          <div><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
          <div className="col-span-2"><label className="label">Config</label><textarea value={form.config} onChange={(e) => setForm((p) => ({ ...p, config: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
