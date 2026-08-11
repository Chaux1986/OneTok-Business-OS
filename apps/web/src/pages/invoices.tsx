import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

const CURRENCIES = ["PGK", "AUD", "USD", "NZD", "GBP", "EUR", "SGD", "JPY", "CNY", "FJD"];

interface Invoice {
  id: string; number: string; customerId: string; date: string;
  dueDate: string; status: string; total: string; amountPaid: string; currency: string;
}

interface Customer { id: string; code: string; name: string; }

export function InvoicesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerId: "", date: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    currency: "PGK",
    lines: [{ description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] as { description: string; quantity: string; unitPrice: string; taxRate: string }[],
  });

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => { const { data } = await api.get("/invoices"); return data.data as Invoice[]; },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/invoices", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setShowForm(false);
      toast.success("Invoice created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const postMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/invoices/${id}/post`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Invoice posted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/invoices/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Invoice updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setDeletingId(null);
      toast.success("Invoice deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function getCustomerName(id: string) {
    return customers.find((c) => c.id === id)?.name || "—";
  }

  async function handleEdit(row: Invoice) {
    const { data: res } = await api.get(`/invoices/${row.id}`);
    const lines = (res.data.lines ?? []) as { description: string; quantity: string; unitPrice: string; taxRate: string }[];
    setForm({
      customerId: row.customerId,
      date: row.date,
      dueDate: row.dueDate,
      currency: row.currency || "PGK",
      lines: lines.length ? lines.map((l) => ({ description: l.description, quantity: l.quantity, unitPrice: l.unitPrice, taxRate: l.taxRate })) : [],
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Invoice>[] = [
    {
      accessorKey: "number",
      header: "Number",
      cell: ({ row }) => <Link to={`/invoices/${row.original.id}`} className="text-sm font-mono font-medium text-brand-600 hover:text-brand-700 underline underline-offset-2 decoration-brand-300/40">{row.original.number}</Link>,
    },
    {
      accessorKey: "customerId",
      header: "Customer",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{getCustomerName(row.original.customerId)}</span>,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span>,
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => (
        <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{Number(row.original.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
      ),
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

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Invoices"
        subtitle={`${invoices.length} invoices`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Invoice</button>}
      />

      <AdvancedDataTable
        columns={columns}
        data={invoices}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No invoices yet"
        emptyDescription="Create your first invoice to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Invoice</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Invoice" : "Create Invoice"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.customerId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="col-span-2">
            <label className="label">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="select">
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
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
