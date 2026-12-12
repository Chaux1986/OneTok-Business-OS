import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

const CURRENCIES = ["PGK", "AUD", "USD", "NZD", "GBP", "EUR", "SGD", "JPY", "CNY", "FJD"];

interface Bill {
  id: string; number: string; supplierId: string; date: string;
  dueDate: string; status: string; total: string; amountPaid: string; currency: string;
}

interface Supplier { id: string; code: string; name: string; }

export function BillsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    supplierId: "", date: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    currency: "PGK",
    lines: [{ description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] as { description: string; quantity: string; unitPrice: string; taxRate: string }[],
  });

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["bills"],
    queryFn: async () => { const { data } = await api.get("/bills"); return data.data as Bill[]; },
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bills", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setShowForm(false);
      toast.success("Bill created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const postMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/bills/${id}/post`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      toast.success("Bill posted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/bills/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Bill updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bills/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setDeletingId(null);
      toast.success("Bill deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function getSupplierName(id: string) {
    return suppliers.find((s) => s.id === id)?.name || "—";
  }

  function handleEdit(row: Bill) {
    setForm({
      supplierId: row.supplierId,
      date: row.date,
      dueDate: row.dueDate,
      currency: row.currency || "PGK",
      lines: [{ description: "", quantity: "1", unitPrice: "0", taxRate: "10" }],
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Bill>[] = [
    {
      accessorKey: "number",
      header: "Number",
      cell: ({ row }) => <Link to={`/bills/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link>,
    },
    {
      accessorKey: "supplierId",
      header: "Supplier",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{getSupplierName(row.original.supplierId)}</span>,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span>,
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{Number(row.original.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>,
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
          {row.original.status === "draft" && (
            <button onClick={(e) => { e.stopPropagation(); postMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-success-600">Post</button>
          )}
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  const totalValue = bills.reduce((s, b) => s + Number(b.total || 0), 0);
  const outstanding = bills.reduce((s, b) => s + Math.max(0, Number(b.total || 0) - Number(b.amountPaid || 0)), 0);
  const draftCount = bills.filter((b) => b.status === "draft").length;
  const overdueCount = bills.filter((b) => b.status === "overdue").length;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Bills"
        subtitle="Track supplier bills, approvals, and what’s still outstanding."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Bill</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total bills", value: `PGK ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: `${bills.length} bills`, tone: "text-slate-900 dark:text-slate-100" },
          { label: "Outstanding", value: `PGK ${outstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: "Awaiting payment", tone: "text-amber-600 dark:text-amber-400" },
          { label: "Drafts", value: String(draftCount), note: "Ready to post", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Overdue", value: String(overdueCount), note: "Need attention", tone: "text-rose-600 dark:text-rose-400" },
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
        data={bills}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="bills"
        title="All bills"
        subtitle="Search, review, and manage supplier bills"
        emptyTitle="No bills yet"
        emptyDescription="Create your first bill to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Bill</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Bill" : "Create Bill"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.supplierId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="col-span-2">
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
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Currency</label>
            <select value={form.currency} onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))} className="select">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          {form.lines.map((line, i) => (
            <div key={i} className="flex gap-2">
              <input placeholder="Description" value={line.description} onChange={(e) => { const lines = [...form.lines]; lines[i].description = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input flex-1" />
              <input placeholder="Qty" value={line.quantity} onChange={(e) => { const lines = [...form.lines]; lines[i].quantity = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-20 text-right" />
              <input placeholder="Price" value={line.unitPrice} onChange={(e) => { const lines = [...form.lines]; lines[i].unitPrice = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-28 text-right" />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between mt-4">
          <button onClick={() => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] }))} className="text-sm text-brand-600 hover:text-brand-700 font-medium">
            + Add Line
          </button>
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
