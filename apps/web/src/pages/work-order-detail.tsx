import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, TabbedLayout, ModalV2, EmptyState } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { useState } from "react";

interface BomItem {
  id: string; itemName: string; description: string | null;
  quantity: string; unit: string; unitCost: string;
  totalCost: string; actualCost: string; type: string;
}

interface WorkOrder {
  id: string; number: string; productName: string;
  quantityPlanned: number; quantityProduced: number;
  status: string; priority: string;
  startDate: string | null; dueDate: string | null;
  estimatedCost: string; actualCost: string;
  bom: BomItem[]; totalEstimatedBom: string; totalActualBom: string;
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showBomForm, setShowBomForm] = useState(false);
  const [bomForm, setBomForm] = useState({ itemName: "", description: "", quantity: "1", unit: "pcs", unitCost: "0", type: "material" });
  const [completeQty, setCompleteQty] = useState(0);
  const [showComplete, setShowComplete] = useState(false);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ["work-order", id],
    queryFn: async () => { const { data } = await api.get(`/work-orders/${id}`); return data.data as WorkOrder; },
    enabled: !!id,
  });

  const startMutation = useMutation({
    mutationFn: async () => api.post(`/work-orders/${id}/start`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-order", id] }); toast.success("Work order started"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async (qty: number) => api.post(`/work-orders/${id}/complete`, { quantityProduced: qty }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-order", id] }); setShowComplete(false); toast.success("Work order completed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addBomMutation = useMutation({
    mutationFn: async (d: typeof bomForm) => api.post(`/work-orders/${id}/bom`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-order", id] }); setShowBomForm(false); setBomForm({ itemName: "", description: "", quantity: "1", unit: "pcs", unitCost: "0", type: "material" }); toast.success("BOM item added"); },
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

  if (error || !order) {
    return (
      <div className="page-container">
        <EmptyState title="Work order not found" description="This work order could not be loaded."
          action={<Link to="/work-orders" className="btn-primary">Back to Work Orders</Link>}
        />
      </div>
    );
  }

  const bomColumns: ColumnDef<BomItem>[] = [
    { accessorKey: "itemName", header: "Item", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.itemName}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.type}</span> },
    { accessorKey: "quantity", header: "Qty", cell: ({ row }) => <span className="text-sm font-mono">{row.original.quantity}</span> },
    { accessorKey: "unit", header: "Unit", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.unit}</span> },
    { accessorKey: "unitCost", header: "Unit Cost", cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.unitCost)}</span> },
    { accessorKey: "totalCost", header: "Total Est.", cell: ({ row }) => <span className="text-sm font-mono font-medium">{fmt(row.original.totalCost)}</span> },
    { accessorKey: "actualCost", header: "Actual", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.actualCost) > 0 ? fmt(row.original.actualCost) : "—"}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`Work Order ${order.number}`}
        subtitle={`${order.productName} · ${order.priority}`}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => navigate("/work-orders")}>Back</button>
            {order.status === "draft" && (
              <button className="btn-primary" onClick={() => startMutation.mutate()} disabled={startMutation.isPending}>Start Production</button>
            )}
            {order.status === "in_progress" && (
              <button className="btn-success" onClick={() => { setCompleteQty(order.quantityPlanned); setShowComplete(true); }}>Complete</button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <StatusBadge status={order.status.replace("_", " ")} />
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Quantity</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{order.quantityProduced} / {order.quantityPlanned}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Estimated Cost</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(order.totalEstimatedBom || order.estimatedCost)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Actual Cost</p>
          <p className={`text-xl font-bold font-mono ${Number(order.totalActualBom) > Number(order.estimatedCost) ? "text-danger-600" : "text-success-600"}`}>{fmt(order.totalActualBom || order.actualCost)}</p>
        </div>
      </div>

      <TabbedLayout
        tabs={[
          { id: "details", label: "Details", content: (
            <div className="card p-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div><p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Product</p><p className="text-sm" style={{ color: "var(--color-text)" }}>{order.productName}</p></div>
                <div><p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Priority</p><p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{order.priority}</p></div>
                <div><p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Start Date</p><p className="text-sm" style={{ color: "var(--color-text)" }}>{order.startDate || "—"}</p></div>
                <div><p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Due Date</p><p className="text-sm" style={{ color: "var(--color-text)" }}>{order.dueDate || "—"}</p></div>
              </div>
            </div>
          )},
          { id: "bom", label: "Bill of Materials", badge: order.bom.length, content: (
            <div className="card">
              <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Materials & Labor · Est: {fmt(order.totalEstimatedBom)} / Actual: {fmt(order.totalActualBom)}</h3>
                <button className="btn-primary text-xs" onClick={() => setShowBomForm(true)}>Add Item</button>
              </div>
              <AdvancedDataTable
                columns={bomColumns}
                data={order.bom}
                searchable
                pageSize={20}
                emptyTitle="No BOM items"
                emptyDescription="Add materials, labor, and overhead items to this work order."
              />
            </div>
          )},
        ]}
      />

      <ModalV2
        open={showBomForm}
        onClose={() => setShowBomForm(false)}
        title="Add BOM Item"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowBomForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => addBomMutation.mutate(bomForm)} disabled={!bomForm.itemName}>Add</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Item Name</label>
            <input value={bomForm.itemName} onChange={(e) => setBomForm((p) => ({ ...p, itemName: e.target.value }))} className="input" placeholder="e.g. Raw material A" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={bomForm.description} onChange={(e) => setBomForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
          <div>
            <label className="label">Type</label>
            <select value={bomForm.type} onChange={(e) => setBomForm((p) => ({ ...p, type: e.target.value }))} className="input">
              <option value="material">Material</option>
              <option value="labor">Labor</option>
              <option value="overhead">Overhead</option>
              <option value="subcontractor">Subcontractor</option>
            </select>
          </div>
          <div>
            <label className="label">Unit</label>
            <input value={bomForm.unit} onChange={(e) => setBomForm((p) => ({ ...p, unit: e.target.value }))} className="input" placeholder="pcs, kg, hrs" />
          </div>
          <div>
            <label className="label">Quantity</label>
            <input value={bomForm.quantity} onChange={(e) => setBomForm((p) => ({ ...p, quantity: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Unit Cost</label>
            <input value={bomForm.unitCost} onChange={(e) => setBomForm((p) => ({ ...p, unitCost: e.target.value }))} className="input" placeholder="0.00" />
          </div>
        </div>
      </ModalV2>

      <ModalV2
        open={showComplete}
        onClose={() => setShowComplete(false)}
        title="Complete Work Order"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowComplete(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => completeMutation.mutate(completeQty)} disabled={completeQty <= 0}>Complete</button>
          </>
        }
      >
        <div>
          <label className="label">Quantity Produced</label>
          <input type="number" value={completeQty} min={1} onChange={(e) => setCompleteQty(Number(e.target.value))} className="input" />
          <p className="text-xs mt-2" style={{ color: "var(--color-text-muted)" }}>Planned quantity: {order.quantityPlanned}</p>
        </div>
      </ModalV2>
    </div>
  );
}
