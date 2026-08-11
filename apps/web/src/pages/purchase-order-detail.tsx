import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, ConfirmDialog } from "../components/index.js";
import { useState } from "react";

interface PurchaseOrderLine {
  id: string; description: string | null; quantity: number;
  unitPrice: string; taxRate: string; taxAmount: string; total: string;
}

interface PurchaseOrder {
  id: string; number: string; supplierId: string; date: string;
  status: string; subtotal: string; taxAmount: string;
  total: string; currency: string; description: string | null;
  reference: string | null; lines: PurchaseOrderLine[];
}

interface Supplier {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; taxNumber: string | null;
}

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmTarget, setConfirmTarget] = useState<"confirm" | "cancel" | null>(null);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ["purchase-order", id],
    queryFn: async () => { const { data } = await api.get(`/purchase-orders/${id}`); return data.data as PurchaseOrder; },
    enabled: !!id,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => api.post(`/purchase-orders/${id}/confirm`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["purchase-order", id] }); setConfirmTarget(null); toast.success("Purchase order confirmed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => api.post(`/purchase-orders/${id}/cancel`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["purchase-order", id] }); setConfirmTarget(null); toast.success("Purchase order cancelled"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <PurchaseOrderDetailSkeleton />;

  if (error || !order) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Purchase order not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This purchase order could not be loaded or does not exist.</p>
          <Link to="/purchase-orders" className="btn-primary">Back to Purchase Orders</Link>
        </div>
      </div>
    );
  }

  const supplier = suppliers.find((s) => s.id === order.supplierId);

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`Purchase Order ${order.number}`}
        subtitle={`${supplier?.name ?? "Unknown"} · ${order.currency}`}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => navigate("/purchase-orders")}>Back</button>
            {order.status === "draft" && (
              <>
                <button className="btn-primary" onClick={() => setConfirmTarget("confirm")}>Confirm</button>
                <button className="btn-danger" onClick={() => setConfirmTarget("cancel")}>Cancel</button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{fmt(order.total)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <StatusBadge status={order.status} />
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Supplier</p>
          <p className="text-xl font-bold truncate" style={{ color: "var(--color-text)" }}>{supplier?.name ?? "—"}</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Supplier</h3>
            {supplier ? (
              <div className="text-sm space-y-0.5" style={{ color: "var(--color-text)" }}>
                <p className="font-medium">{supplier.name}</p>
                {supplier.address && <p style={{ color: "var(--color-text-secondary)" }}>{supplier.address}</p>}
                {supplier.email && <p style={{ color: "var(--color-text-secondary)" }}>{supplier.email}</p>}
                {supplier.phone && <p style={{ color: "var(--color-text-secondary)" }}>{supplier.phone}</p>}
                {supplier.taxNumber && <p style={{ color: "var(--color-text-secondary)" }}>Tax: {supplier.taxNumber}</p>}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>—</p>
            )}
          </div>
          <div className="text-left sm:text-right">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Order Details</h3>
            <div className="text-sm space-y-1" style={{ color: "var(--color-text)" }}>
              <div className="flex justify-between sm:justify-end gap-4">
                <span style={{ color: "var(--color-text-secondary)" }}>Date:</span>
                <span>{order.date}</span>
              </div>
              {order.reference && (
                <div className="flex justify-between sm:justify-end gap-4">
                  <span style={{ color: "var(--color-text-secondary)" }}>Reference:</span>
                  <span>{order.reference}</span>
                </div>
              )}
              <div className="flex justify-between sm:justify-end gap-4">
                <span style={{ color: "var(--color-text-secondary)" }}>Currency:</span>
                <span>{order.currency}</span>
              </div>
            </div>
          </div>
        </div>

        <table className="w-full text-sm mb-8">
          <thead>
            <tr className="border-y" style={{ borderColor: "var(--color-border)" }}>
              <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Description</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Qty</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Unit Price</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Tax</th>
              <th className="py-3 pl-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => (
              <tr key={line.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-3 pr-4" style={{ color: "var(--color-text)" }}>{line.description || "—"}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{line.quantity}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{fmt(line.unitPrice)}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{line.taxRate}%</td>
                <td className="py-3 pl-4 text-right font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(line.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2">
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Subtotal</span>
              <span className="font-mono">{fmt(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Tax Total</span>
              <span className="font-mono">{fmt(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
              <span>Grand Total</span>
              <span className="font-mono">{fmt(order.total)}</span>
            </div>
          </div>
        </div>

        {order.description && (
          <div className="mt-8 pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Notes</h3>
            <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--color-text-secondary)" }}>{order.description}</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmTarget === "confirm"}
        title="Confirm Purchase Order"
        message="Are you sure you want to confirm this purchase order? This will lock the order for processing."
        confirmLabel="Confirm"
        variant="primary"
        onConfirm={() => confirmMutation.mutate()}
        onClose={() => setConfirmTarget(null)}
      />
      <ConfirmDialog
        open={confirmTarget === "cancel"}
        title="Cancel Purchase Order"
        message="Are you sure you want to cancel this purchase order? This action cannot be undone."
        confirmLabel="Cancel Order"
        variant="danger"
        onConfirm={() => cancelMutation.mutate()}
        onClose={() => setConfirmTarget(null)}
      />
    </div>
  );
}

function PurchaseOrderDetailSkeleton() {
  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div className="h-7 w-48 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        <div className="h-9 w-32 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
      </div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        ))}
      </div>
      <div className="card p-6 space-y-6">
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-2">
            <div className="h-4 w-16 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
            <div className="h-4 w-48 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
            <div className="h-4 w-36 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-24 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
            <div className="h-4 w-32 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
            <div className="h-4 w-28 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-10 w-full rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          ))}
        </div>
        <div className="h-24 w-72 rounded animate-pulse ml-auto" style={{ backgroundColor: "var(--color-surface)" }} />
      </div>
    </div>
  );
}
