import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface StockLevel {
  id: string; productId: string; branchId: string;
  quantity: number; reservedQuantity: number; updatedAt: string;
}

interface Product { id: string; sku: string; name: string; minStock: number; reorderPoint: number; }

interface Branch { id: string; code: string; name: string; }

export function StockLevelsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ productId: "", branchId: "", type: "adjustment" as "in" | "out" | "adjustment", quantity: 0, notes: "" });

  const { data: stockLevels = [], isLoading } = useQuery({
    queryKey: ["stock-levels"],
    queryFn: async () => { const { data } = await api.get("/stock-levels"); return data.data as StockLevel[]; },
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

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/stock-levels/adjust", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["stock-levels"] }); setShowForm(false); setForm({ productId: "", branchId: "", type: "adjustment", quantity: 0, notes: "" }); toast.success("Stock adjusted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<StockLevel>[] = [
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => {
        const p = productMap.get(row.original.productId);
        return <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{p?.name ?? row.original.productId.slice(0, 8)}</span>;
      },
    },
    {
      id: "sku",
      header: "SKU",
      cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{productMap.get(row.original.productId)?.sku ?? "—"}</span>,
    },
    {
      id: "branch",
      header: "Branch",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{branchMap.get(row.original.branchId)?.name ?? row.original.branchId.slice(0, 8)}</span>,
    },
    {
      accessorKey: "quantity",
      header: "On Hand",
      cell: ({ row }) => {
        const p = productMap.get(row.original.productId);
        const isLow = p ? row.original.quantity <= p.minStock : false;
        return <span className={`text-sm font-mono font-medium ${isLow ? "text-red-500" : ""}`} style={{ color: isLow ? undefined : "var(--color-text)" }}>{row.original.quantity}</span>;
      },
    },
    {
      accessorKey: "reservedQuantity",
      header: "Reserved",
      cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.reservedQuantity}</span>,
    },
    {
      id: "available",
      header: "Available",
      cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{row.original.quantity - row.original.reservedQuantity}</span>,
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Stock Levels" subtitle="Track stock on hand across warehouses and locations."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Adjust Stock</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="stock-levels"
        title="All stock levels"
        subtitle="Search, sort, and export stock levels"
        columns={columns}
        data={stockLevels}
        isLoading={isLoading}
        searchable={true}
        pageSize={15}
        emptyTitle="No stock levels yet"
        emptyDescription="Stock levels will appear here once products are created and stock is tracked."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Adjust Stock</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Adjust Stock"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.productId || !form.branchId || form.quantity === 0 || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Save Adjustment"}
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
          <div className="col-span-2">
            <label className="label">Branch</label>
            <select value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))} className="select" required>
              <option value="">Select branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as "in" | "out" | "adjustment" }))} className="select">
              <option value="in">Stock In (+)</option>
              <option value="out">Stock Out (−)</option>
              <option value="adjustment">Set Exact</option>
            </select>
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))} className="input" placeholder="0" />
          </div>
          <div className="col-span-2">
            <label className="label">Notes (optional)</label>
            <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
