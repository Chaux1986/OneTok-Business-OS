import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface CustomerPrice {
  id: string; customerId: string; productId: string;
  unitPrice: string; currency: string; minQuantity: string;
}

export function CustomerPricingPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerId: "", productId: "", unitPrice: "0", currency: "PGK", minQuantity: "1",
  });

  const { data: prices = [], isLoading } = useQuery({
    queryKey: ["customer-pricing"],
    queryFn: async () => { const { data } = await api.get("/customer-pricing"); return data.data as CustomerPrice[]; },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as { id: string; code: string; name: string }[]; },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => { const { data } = await api.get("/products"); return data.data as { id: string; name: string }[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/customer-pricing", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-pricing"] }); setShowForm(false); toast.success("Customer price created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/customer-pricing/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-pricing"] }); setShowForm(false); setEditingId(null); toast.success("Customer price updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/customer-pricing/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-pricing"] }); setDeletingId(null); toast.success("Customer price deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getCustomerName(id: string) { return customers.find((c) => c.id === id)?.name || "—"; }
  function getProductName(id: string) { return products.find((p) => p.id === id)?.name || "—"; }

  function handleEdit(row: CustomerPrice) {
    setForm({ customerId: row.customerId, productId: row.productId, unitPrice: row.unitPrice, currency: row.currency || "PGK", minQuantity: row.minQuantity });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<CustomerPrice>[] = [
    { accessorKey: "customerId", header: "Customer", cell: ({ row }) => <span className="text-sm">{getCustomerName(row.original.customerId)}</span> },
    { accessorKey: "productId", header: "Product", cell: ({ row }) => <span className="text-sm">{getProductName(row.original.productId)}</span> },
    { accessorKey: "unitPrice", header: "Unit Price", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span> },
    { accessorKey: "currency", header: "Currency", cell: ({ row }) => <span className="text-sm">{row.original.currency}</span> },
    { accessorKey: "minQuantity", header: "Min Qty", cell: ({ row }) => <span className="text-sm">{row.original.minQuantity}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Customer Pricing" subtitle="Manage customer-specific pricing agreements."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Price</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="customer-pricing"
        title="All price records"
        subtitle="Search, sort, and export price records"
        columns={columns} data={prices} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No customer pricing" emptyDescription="Set customer-specific prices to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Price</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Price" : "Create Price"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)}
              disabled={!form.customerId || !form.productId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="select">
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Product</label>
            <select value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="select">
              <option value="">Select product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Unit Price</label>
            <input type="number" value={form.unitPrice} onChange={(e) => setForm((p) => ({ ...p, unitPrice: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Currency</label>
            <select value={form.currency} onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))} className="select">
              <option value="PGK">PGK</option>
              <option value="AUD">AUD</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label className="label">Min Quantity</label>
            <input type="number" value={form.minQuantity} onChange={(e) => setForm((p) => ({ ...p, minQuantity: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this price record?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
