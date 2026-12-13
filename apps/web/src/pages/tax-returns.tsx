import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";
import { type ColumnDef } from "@tanstack/react-table";

interface TaxReturn {
  id: string; period: string; taxType: string; startDate: string;
  endDate: string; totalSales: string; totalPurchases: string;
  taxOnSales: string; taxOnPurchases: string; netTaxPayable: string;
  status: string; filedDate: string | null;
}

export function TaxReturnsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ taxType: "GST", period: "", startDate: "", endDate: "" });

  const { data: returns = [], isLoading } = useQuery({
    queryKey: ["tax-returns"],
    queryFn: async () => { const { data } = await api.get("/tax-returns"); return data.data as TaxReturn[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/tax-returns", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-returns"] }); setShowForm(false); setEditingId(null); setForm({ taxType: "GST", period: "", startDate: "", endDate: "" }); toast.success("Tax return created"); },
    onError: () => toast.error("Failed to create tax return"),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/tax-returns/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-returns"] }); setShowForm(false); setEditingId(null); setForm({ taxType: "GST", period: "", startDate: "", endDate: "" }); toast.success("Tax return updated"); },
    onError: () => toast.error("Failed to update"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/tax-returns/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-returns"] }); setDeletingId(null); toast.success("Tax return deleted"); },
    onError: () => toast.error("Failed to delete"),
  });

  const fileMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/tax-returns/${id}/file`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-returns"] }); toast.success("Tax return filed"); },
    onError: () => toast.error("Failed to file tax return"),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: TaxReturn) {
    setForm({ taxType: row.taxType, period: row.period, startDate: row.startDate, endDate: row.endDate });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<TaxReturn>[] = [
    { accessorKey: "period", header: "Period", cell: ({ row }) => <Link to={`/tax-returns/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.period}</Link> },
    {
      accessorKey: "totalSales",
      header: "Sales",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(row.original.totalSales)}</span></div>,
    },
    {
      accessorKey: "taxOnSales",
      header: "Tax on Sales",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(row.original.taxOnSales)}</span></div>,
    },
    {
      accessorKey: "totalPurchases",
      header: "Purchases",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(row.original.totalPurchases)}</span></div>,
    },
    {
      accessorKey: "taxOnPurchases",
      header: "Tax on Purchases",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(row.original.taxOnPurchases)}</span></div>,
    },
    {
      accessorKey: "netTaxPayable",
      header: "Net Tax",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.netTaxPayable)}</span></div>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <div className="text-center"><StatusBadge status={row.original.status} /></div>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          {row.original.status === "draft"
            ? <button onClick={(e) => { e.stopPropagation(); fileMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-success-600">File</button>
            : null}
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Tax Returns (GST)" subtitle="Create, review, and manage returns."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Return</button>}
      />

      <AdvancedDataTable
        exportable={true}
        exportFilename="tax-returns"
        title="All returns"
        subtitle="Search, sort, and export returns"
        columns={columns}
        data={returns}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No tax returns yet"
        emptyDescription="Create your first tax return to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Return</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Tax Return" : "Create Tax Return"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.period || !form.startDate || !form.endDate}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Period (e.g. 2024-Q1)</label>
            <input value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" />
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
