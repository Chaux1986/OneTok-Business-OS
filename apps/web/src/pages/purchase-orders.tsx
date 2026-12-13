import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface PurchaseOrder {
  id: string; number: string; supplierId: string;
  date: string; status: string; total: string; currency: string;
}

interface Supplier { id: string; code: string; name: string; }

export function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    supplierId: "",
    date: new Date().toISOString().split("T")[0],
  });

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: async () => { const { data } = await api.get("/purchase-orders"); return data.data as PurchaseOrder[]; },
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/purchase-orders", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      setShowForm(false);
      toast.success("Purchase order created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/purchase-orders/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Purchase order updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/purchase-orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      setDeletingId(null);
      toast.success("Purchase order deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: PurchaseOrder) {
    setForm({
      supplierId: row.supplierId,
      date: row.date,
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<PurchaseOrder>[] = [
    {
      accessorKey: "number",
      header: "Number",
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span>,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span>,
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.total)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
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

  const totalValue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const draftCount = orders.filter((o) => o.status === "draft").length;
  const approvedCount = orders.filter((o) => ["approved", "sent", "received"].includes(o.status)).length;
  const pendingCount = orders.filter((o) => !["received", "cancelled", "voided"].includes(o.status)).length;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Purchase Orders"
        subtitle="Create and track supplier orders from draft to receipt."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Purchase Order</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total orders", value: String(orders.length), note: "All purchase orders", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Open orders", value: String(pendingCount), note: "Not yet closed", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Drafts", value: String(draftCount), note: "Need review", tone: "text-amber-600 dark:text-amber-400" },
          { label: "Total value", value: `PGK ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: `${approvedCount} approved/sent/received`, tone: "text-slate-900 dark:text-slate-100" },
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
        data={orders}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="purchase-orders"
        title="All purchase orders"
        subtitle="Search and manage supplier purchase orders"
        onRowClick={(row) => navigate(`/purchase-orders/${row.id}`)}
        emptyTitle="No purchase orders yet"
        emptyDescription="Purchase orders will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Purchase Order</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Purchase Order" : "Create Purchase Order"}
        size="md"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.supplierId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Supplier</label>
            <select value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))} className="select">
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" />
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
