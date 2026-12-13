import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface Branch { id: string; code: string; name: string; }
interface Product { id: string; sku: string; name: string; }
interface Movement { id: string; productId: string; branchId: string; type: string; quantity: number; notes: string | null; createdAt: string; }

export function StockTransfersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ productId: "", fromBranchId: "", toBranchId: "", quantity: 1, notes: "" });

  const { data: movements = [], isLoading } = useQuery({
    queryKey: ["stock-movements"],
    queryFn: async () => { const { data } = await api.get("/stock-levels/movements"); return data.data as Movement[]; },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products-all"],
    queryFn: async () => { const { data } = await api.get("/products?limit=1000"); return (data.data?.data ?? data.data) as Product[]; },
  });

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => { const { data } = await api.get("/branches"); return data.data as Branch[]; },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));

  const transfers = movements.filter((m) => m.type === "transfer");

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/stock-transfers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["stock-movements"] }); setShowForm(false); setForm({ productId: "", fromBranchId: "", toBranchId: "", quantity: 1, notes: "" }); toast.success("Stock transferred"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns = [
    { id: "product", header: "Product", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{productMap.get(row.original.productId)?.name ?? row.original.productId.slice(0, 8)}</span> },
    { id: "sku", header: "SKU", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{productMap.get(row.original.productId)?.sku ?? "—"}</span> },
    { id: "from", header: "From Branch", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{branchMap.get(row.original.branchId)?.name ?? row.original.branchId.slice(0, 8)}</span> },
    { accessorKey: "quantity", header: "Qty", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm font-mono font-medium text-red-500">{row.original.quantity}</span> },
    { accessorKey: "notes", header: "Notes", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.notes || "—"}</span> },
    { accessorKey: "createdAt", header: "Date", cell: ({ row }: { row: { original: Movement } }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{new Date(row.original.createdAt).toLocaleDateString()}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Stock Transfers" subtitle="Record stock movements between locations."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Transfer</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="stock-transfers"
        title="All transfers"
        subtitle="Search, sort, and export transfers"
        columns={columns} data={transfers} isLoading={isLoading} searchable={true} pageSize={15}
        emptyTitle="No transfers" emptyDescription="Transfer stock between branches."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>New Transfer</button>} />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Transfer Stock"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.productId || !form.fromBranchId || !form.toBranchId || form.quantity < 1 || createMutation.isPending}>
              {createMutation.isPending ? "Transferring..." : "Transfer"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Product</label>
            <select value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="select" required>
              <option value="">Select product</option>
              {products.map((p) => <option key={p.id} value={p.id}>[{p.sku}] {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">From Branch</label>
            <select value={form.fromBranchId} onChange={(e) => setForm((p) => ({ ...p, fromBranchId: e.target.value }))} className="select" required>
              <option value="">Select source</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">To Branch</label>
            <select value={form.toBranchId} onChange={(e) => setForm((p) => ({ ...p, toBranchId: e.target.value }))} className="select" required>
              <option value="">Select destination</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" min={1} value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))} className="input" />
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
