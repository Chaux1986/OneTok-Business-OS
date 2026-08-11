import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface Batch { id: string; batchNo: string; productId: string; warehouseId: string; quantity: number; expiryDate: string | null; costPrice: string; notes: string | null; }

export function ProductBatchesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ productId: "", warehouseId: "", batchNo: "", expiryDate: "", quantity: "0", costPrice: "0", notes: "" });

  const { data: products } = useQuery({
    queryKey: ["products-list"],
    queryFn: async () => { const { data } = await api.get("/products?limit=1000"); return data.data as Array<{ id: string; name: string; sku: string }>; },
  });

  const { data: warehouses } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => { const { data } = await api.get("/warehouses"); return data.data as Array<{ id: string; name: string }>; },
  });

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ["product-batches"],
    queryFn: async () => { const { data } = await api.get("/product-batches"); return data.data as Batch[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/product-batches", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-batches"] }); setShowForm(false); toast.success("Batch created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/product-batches/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-batches"] }); setDeletingId(null); toast.success("Batch deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Batch>[] = [
    { accessorKey: "batchNo", header: "Batch No", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.batchNo}</span> },
    { accessorKey: "quantity", header: "Qty", cell: ({ row }) => <span className="text-sm font-mono">{row.original.quantity}</span> },
    { accessorKey: "expiryDate", header: "Expiry", cell: ({ row }) => <span className="text-sm">{row.original.expiryDate || "—"}</span> },
    { accessorKey: "costPrice", header: "Cost", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.costPrice).toLocaleString()}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Batch Tracking" subtitle="Manage product batches and expiry dates"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Batch</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={batches} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No batches" emptyDescription="Create a batch to track inventory by lot." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Batch" size="md"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.productId || !form.warehouseId || !form.batchNo}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Product</label><select value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="input"><option value="">Select...</option>{(products || []).map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}</select></div>
          <div><label className="label">Warehouse</label><select value={form.warehouseId} onChange={(e) => setForm((p) => ({ ...p, warehouseId: e.target.value }))} className="input"><option value="">Select...</option>{(warehouses || []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
          <div><label className="label">Batch No</label><input value={form.batchNo} onChange={(e) => setForm((p) => ({ ...p, batchNo: e.target.value }))} className="input" /></div>
          <div><label className="label">Expiry Date</label><input type="date" value={form.expiryDate} onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Quantity</label><input type="number" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} className="input" /></div>
          <div><label className="label">Cost Price</label><input value={form.costPrice} onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)} />
    </div>
  );
}
