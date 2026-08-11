import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface StockCount { id: string; warehouseId: string; countDate: string; status: string; notes: string | null; items?: { productId: string; systemQuantity: number; countedQuantity: number; difference: number }[]; }

export function StockCountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showComplete, setShowComplete] = useState<string | null>(null);
  const [completeItems, setCompleteItems] = useState<{ productId: string; systemQuantity: number; countedQuantity: number }[]>([]);
  const [form, setForm] = useState({ warehouseId: "", countDate: new Date().toISOString().split("T")[0], notes: "" });

  const { data: warehouses } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => { const { data } = await api.get("/warehouses"); return data.data as Array<{ id: string; name: string }>; },
  });

  const { data: products } = useQuery({
    queryKey: ["products-list"],
    queryFn: async () => { const { data } = await api.get("/products?limit=1000"); return data.data as Array<{ id: string; name: string; sku: string }>; },
  });

  const { data: stockLevels } = useQuery({
    queryKey: ["stock-levels"],
    queryFn: async () => { const { data } = await api.get("/stock-levels"); return data.data as Array<{ productId: string; branchId: string; quantity: number }>; },
  });

  const { data: counts = [], isLoading } = useQuery({
    queryKey: ["stock-counts"],
    queryFn: async () => { const { data } = await api.get("/stock-counts"); return data.data as StockCount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/stock-counts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["stock-counts"] }); setShowForm(false); toast.success("Stock count created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async ({ id, items }: { id: string; items: typeof completeItems }) => api.post(`/stock-counts/${id}/complete`, { items }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["stock-counts"] }); setShowComplete(null); toast.success("Stock count completed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/stock-counts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["stock-counts"] }); setDeletingId(null); toast.success("Stock count deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const productMap = new Map((products || []).map((p) => [p.id, p]));
  const productStockMap = new Map<string, number>();
  for (const sl of stockLevels || []) {
    productStockMap.set(sl.productId, (productStockMap.get(sl.productId) ?? 0) + sl.quantity);
  }

  const columns: ColumnDef<StockCount>[] = [
    { accessorKey: "countDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.countDate}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "notes", header: "Notes", cell: ({ row }) => <span className="text-sm">{row.original.notes || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        {row.original.status === "draft" && <button className="text-xs text-brand-600 hover:underline" onClick={() => { setShowComplete(row.original.id); setCompleteItems([]); }}>Complete</button>}
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Stock Counts" subtitle="Physical inventory counting and reconciliation"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Count</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={counts} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No stock counts" emptyDescription="Create a stock count to reconcile physical inventory." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Stock Count" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.warehouseId}>Create</button></>}
      >
        <div className="grid gap-4">
          <div><label className="label">Warehouse</label><select value={form.warehouseId} onChange={(e) => setForm((p) => ({ ...p, warehouseId: e.target.value }))} className="input"><option value="">Select...</option>{(warehouses || []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
          <div><label className="label">Count Date</label><input type="date" value={form.countDate} onChange={(e) => setForm((p) => ({ ...p, countDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ModalV2 open={!!showComplete} onClose={() => setShowComplete(null)} title="Complete Stock Count" size="lg"
        footer={<><button className="btn-secondary" onClick={() => setShowComplete(null)}>Cancel</button><button className="btn-primary" onClick={() => showComplete && completeMutation.mutate({ id: showComplete, items: completeItems })} disabled={completeItems.length === 0}>Save & Complete</button></>}
      >
        <div className="mb-2">
          <select className="input mb-2" onChange={(e) => {
            const pid = e.target.value;
            if (!pid) return;
            const sysQty = productStockMap.get(pid) ?? 0;
            setCompleteItems((p) => [...p, { productId: pid, systemQuantity: sysQty, countedQuantity: sysQty }]);
          }} value="">
            <option value="">Add product...</option>
            {(products || []).map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name} (sys: {productStockMap.get(p.id) ?? 0})</option>)}
          </select>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-b" style={{ borderColor: "var(--color-border)" }}><th className="text-left px-2 py-1">Product</th><th className="text-right px-2 py-1">System</th><th className="text-right px-2 py-1">Counted</th><th className="text-right px-2 py-1">Diff</th><th></th></tr></thead>
          <tbody>
            {completeItems.map((item, i) => {
              const p = productMap.get(item.productId);
              const diff = item.countedQuantity - item.systemQuantity;
              return (
                <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-2 py-1">{p?.sku || item.productId}</td>
                  <td className="px-2 py-1 text-right font-mono">{item.systemQuantity}</td>
                  <td className="px-2 py-1"><input type="number" value={item.countedQuantity} onChange={(e) => { const c = [...completeItems]; c[i] = { ...c[i], countedQuantity: Number(e.target.value) }; setCompleteItems(c); }} className="input w-20 text-right" /></td>
                  <td className={`px-2 py-1 text-right font-mono ${diff !== 0 ? "text-danger-600" : ""}`}>{diff > 0 ? `+${diff}` : diff}</td>
                  <td><button className="text-xs text-danger-600" onClick={() => setCompleteItems((p) => p.filter((_, idx) => idx !== i))}>X</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)} />
    </div>
  );
}
