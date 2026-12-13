import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";
import { type ColumnDef } from "@tanstack/react-table";

interface FixedAsset {
  id: string; code: string; name: string; category: string | null;
  purchaseDate: string; purchaseCost: string; currentValue: string;
  residualValue: string; usefulLifeMonths: string; depreciationMethod: string;
  serialNumber: string | null; description: string | null;
  accumulatedDepreciation: string; status: string; location: string | null;
}

export function FixedAssetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: "", name: "", description: "", category: "", purchaseDate: "", purchaseCost: "0", residualValue: "0", usefulLifeMonths: "60", depreciationMethod: "straight_line", location: "", serialNumber: "" });

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["fixed-assets"],
    queryFn: async () => { const { data } = await api.get("/fixed-assets"); return data.data as FixedAsset[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/fixed-assets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["fixed-assets"] }); setShowForm(false); setEditingId(null); setForm({ code: "", name: "", description: "", category: "", purchaseDate: "", purchaseCost: "0", residualValue: "0", usefulLifeMonths: "60", depreciationMethod: "straight_line", location: "", serialNumber: "" }); toast.success("Fixed asset registered"); },
    onError: () => toast.error("Failed to register fixed asset"),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/fixed-assets/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["fixed-assets"] }); setShowForm(false); setEditingId(null); setForm({ code: "", name: "", description: "", category: "", purchaseDate: "", purchaseCost: "0", residualValue: "0", usefulLifeMonths: "60", depreciationMethod: "straight_line", location: "", serialNumber: "" }); toast.success("Fixed asset updated"); },
    onError: () => toast.error("Failed to update"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/fixed-assets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["fixed-assets"] }); setDeletingId(null); toast.success("Fixed asset deleted"); },
    onError: () => toast.error("Failed to delete"),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: FixedAsset) {
    setForm({ code: row.code, name: row.name, description: row.description ?? "", category: row.category ?? "", purchaseDate: row.purchaseDate, purchaseCost: row.purchaseCost, residualValue: row.residualValue ?? "0", usefulLifeMonths: row.usefulLifeMonths ?? "60", depreciationMethod: row.depreciationMethod ?? "straight_line", location: row.location ?? "", serialNumber: row.serialNumber ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<FixedAsset>[] = [
    { accessorKey: "code", header: "Code", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.code}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <Link to={`/fixed-assets/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.category || "—"}</span> },
    {
      accessorKey: "purchaseCost",
      header: "Cost",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(row.original.purchaseCost)}</span></div>,
    },
    {
      accessorKey: "currentValue",
      header: "Current Value",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.currentValue)}</span></div>,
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
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  const totalCost = assets.reduce((s, a) => s + Number(a.purchaseCost || 0), 0);
  const totalCurrent = assets.reduce((s, a) => s + Number(a.currentValue || 0), 0);
  const activeCount = assets.filter((a) => a.status === "active").length;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Fixed Assets"
        subtitle="Track assets, depreciation, and current book value."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Asset</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total assets", value: String(assets.length), note: "All fixed assets", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "In service", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Purchase cost", value: fmt(String(totalCost)), note: "Original cost", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Current value", value: fmt(String(totalCurrent)), note: "Net book value", tone: "text-blue-600 dark:text-blue-400" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable
        columns={columns}
        data={assets}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No fixed assets yet"
        emptyDescription="Register your first fixed asset to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Register Asset</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Fixed Asset" : "Register Fixed Asset"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.code || !form.name || !form.purchaseDate}>
              {editingId ? "Update" : "Register"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Asset Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Category</label>
            <input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Purchase Date</label>
            <input type="date" value={form.purchaseDate} onChange={(e) => setForm((p) => ({ ...p, purchaseDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Purchase Cost (PGK)</label>
            <input type="number" value={form.purchaseCost} onChange={(e) => setForm((p) => ({ ...p, purchaseCost: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Residual Value (PGK)</label>
            <input type="number" value={form.residualValue} onChange={(e) => setForm((p) => ({ ...p, residualValue: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Useful Life (months)</label>
            <input type="number" value={form.usefulLifeMonths} onChange={(e) => setForm((p) => ({ ...p, usefulLifeMonths: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Location</label>
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Serial Number</label>
            <input value={form.serialNumber} onChange={(e) => setForm((p) => ({ ...p, serialNumber: e.target.value }))} className="input" />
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
