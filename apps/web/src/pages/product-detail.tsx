import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";
import { mulDecimal } from "../lib/money.js";
import { toast } from "react-hot-toast";

interface StockLevel {
  id: string; branchId: string; quantity: number;
}

interface StockMovement {
  id: string; type: string; quantity: number; notes?: string;
  createdAt: string; branchId: string;
}

interface Product {
  id: string; sku: string; name: string; type: string;
  unit: string; costPrice: string; sellPrice: string; taxRate: string;
  minStock: number; isActive: boolean; description: string | null;
  stockLevels: StockLevel[]; movements: StockMovement[];
}

const typeLabels: Record<string, string> = {
  in: "In", out: "Out", adjustment: "Adjustment",
};

const typeColors: Record<string, string> = {
  in: "text-green-600", out: "text-red-600", adjustment: "text-yellow-600",
};

function fmt(n: string) {
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ type: "in", quantity: 1, notes: "" });

  const { data: product, isLoading, error } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => { const { data } = await api.get(`/products/${id}`); return data.data as Product; },
    enabled: !!id,
  });

  const adjustMutation = useMutation({
    mutationFn: async (d: typeof adjustForm) => api.post("/products/adjust-stock", { ...d, productId: id!, branchId: "00000000-0000-0000-0000-000000000000", quantity: Number(d.quantity) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product", id] });
      setAdjustOpen(false);
      setAdjustForm({ type: "in", quantity: 1, notes: "" });
      toast.success("Stock adjusted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Product not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This product could not be loaded or does not exist.</p>
          <Link to="/products" className="btn-primary">Back to Products</Link>
        </div>
      </div>
    );
  }

  const totalStock = product.stockLevels.reduce((s, l) => s + l.quantity, 0);
  const stockValue = mulDecimal(String(totalStock), product.costPrice);

  return (
    <div className="page-container">
      <PageHeaderV2 title={product.name} subtitle={`SKU: ${product.sku}`} actions={
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setAdjustOpen(true)}>Adjust Stock</button>
          <Link to="/products" className="btn-secondary">Back</Link>
        </div>
      } />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>SKU</p>
          <p className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{product.sku}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Type</p>
          <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{product.type.replace("_", " ")}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Unit</p>
          <p className="text-sm" style={{ color: "var(--color-text)" }}>{product.unit}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <StatusBadge status={product.isActive ? "active" : "inactive"} />
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Cost Price</p>
          <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(product.costPrice)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Sell Price</p>
          <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(product.sellPrice)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>On Hand</p>
          <p className={`text-lg font-bold font-mono ${totalStock <= product.minStock ? "text-red-600" : ""}`}>{totalStock}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Stock Value</p>
          <p className="text-sm font-mono font-semibold" style={{ color: "var(--color-text)" }}>{fmt(String(stockValue))}</p>
        </div>
      </div>

      <div className="card mb-6">
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Stock Movements</h3>
        </div>
        {product.movements.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No movements recorded</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Date</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Type</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Qty</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {product.movements.map((m) => (
                <tr key={m.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{new Date(m.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-3 text-sm">
                    <span className={`font-medium ${typeColors[m.type] ?? ""}`}>{typeLabels[m.type] ?? m.type}</span>
                  </td>
                  <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td>
                  <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text-muted)" }}>{m.notes ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {adjustOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setAdjustOpen(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--color-text)" }}>Adjust Stock</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Type</label>
                <select className="input w-full" value={adjustForm.type} onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}>
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                  <option value="adjustment">Adjustment</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Quantity</label>
                <input className="input w-full" type="number" min="0" value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Notes</label>
                <input className="input w-full" value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button className="btn-secondary" onClick={() => setAdjustOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={() => adjustMutation.mutate(adjustForm)} disabled={adjustMutation.isPending || adjustForm.quantity <= 0}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
