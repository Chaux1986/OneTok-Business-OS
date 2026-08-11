import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, ConfirmDialog } from "../components/index.js";
import { useState } from "react";

interface QuoteLine {
  id: string; description: string; quantity: string; unitPrice: string;
  discount: string; taxRate: string; subtotal: string; taxAmount: string; total: string;
}

interface Quote {
  id: string; number: string; customerId: string; date: string;
  validUntil: string | null; status: string; subtotal: string;
  taxAmount: string; total: string; description: string | null;
  notes: string | null; lines: QuoteLine[];
}

interface Customer {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; taxNumber: string | null;
}

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmTarget, setConfirmTarget] = useState<"accept" | "void" | null>(null);

  const { data: quote, isLoading, error } = useQuery({
    queryKey: ["quote", id],
    queryFn: async () => { const { data } = await api.get(`/quotes/${id}`); return data.data as Quote; },
    enabled: !!id,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  const acceptMutation = useMutation({
    mutationFn: async () => api.post(`/quotes/${id}/accept`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quote", id] }); setConfirmTarget(null); toast.success("Quote accepted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const voidMutation = useMutation({
    mutationFn: async () => api.post(`/quotes/${id}/void`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quote", id] }); setConfirmTarget(null); toast.success("Quote voided"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <QuoteDetailSkeleton />;

  if (error || !quote) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Quote not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This quote could not be loaded or does not exist.</p>
          <Link to="/quotes" className="btn-primary">Back to Quotes</Link>
        </div>
      </div>
    );
  }

  const customer = customers.find((c) => c.id === quote.customerId);

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`Quote ${quote.number}`}
        subtitle={customer?.name ?? "Unknown"}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => navigate("/quotes")}>Back</button>
            {quote.status === "draft" && (
              <>
                <button className="btn-primary" onClick={() => setConfirmTarget("accept")}>Accept</button>
                <button className="btn-danger" onClick={() => setConfirmTarget("void")}>Void</button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{fmt(quote.total)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <StatusBadge status={quote.status} />
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Customer</p>
          <p className="text-xl font-bold truncate" style={{ color: "var(--color-text)" }}>{customer?.name ?? "—"}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Valid Until</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{quote.validUntil || "—"}</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Customer</h3>
            {customer ? (
              <div className="text-sm space-y-0.5" style={{ color: "var(--color-text)" }}>
                <p className="font-medium">{customer.name}</p>
                {customer.address && <p style={{ color: "var(--color-text-secondary)" }}>{customer.address}</p>}
                {customer.email && <p style={{ color: "var(--color-text-secondary)" }}>{customer.email}</p>}
                {customer.phone && <p style={{ color: "var(--color-text-secondary)" }}>{customer.phone}</p>}
                {customer.taxNumber && <p style={{ color: "var(--color-text-secondary)" }}>Tax: {customer.taxNumber}</p>}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>—</p>
            )}
          </div>
          <div className="text-left sm:text-right">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Quote Details</h3>
            <div className="text-sm space-y-1" style={{ color: "var(--color-text)" }}>
              <div className="flex justify-between sm:justify-end gap-4">
                <span style={{ color: "var(--color-text-secondary)" }}>Date:</span>
                <span>{quote.date}</span>
              </div>
              {quote.validUntil && (
                <div className="flex justify-between sm:justify-end gap-4">
                  <span style={{ color: "var(--color-text-secondary)" }}>Valid Until:</span>
                  <span>{quote.validUntil}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <table className="w-full text-sm mb-8">
          <thead>
            <tr className="border-y" style={{ borderColor: "var(--color-border)" }}>
              <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Description</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Qty</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Unit Price</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Disc</th>
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Tax</th>
              <th className="py-3 pl-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line) => (
              <tr key={line.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-3 pr-4" style={{ color: "var(--color-text)" }}>{line.description}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{Number(line.quantity).toFixed(2)}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{fmt(line.unitPrice)}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{Number(line.discount) > 0 ? fmt(line.discount) : "—"}</td>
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
              <span className="font-mono">{fmt(quote.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Tax Total</span>
              <span className="font-mono">{fmt(quote.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
              <span>Grand Total</span>
              <span className="font-mono">{fmt(quote.total)}</span>
            </div>
          </div>
        </div>

        {quote.notes && (
          <div className="mt-8 pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Notes</h3>
            <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--color-text-secondary)" }}>{quote.notes}</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmTarget === "accept"}
        title="Accept Quote"
        message="Are you sure you want to accept this quote? This action cannot be undone."
        confirmLabel="Accept"
        variant="primary"
        onConfirm={() => acceptMutation.mutate()}
        onClose={() => setConfirmTarget(null)}
      />
      <ConfirmDialog
        open={confirmTarget === "void"}
        title="Void Quote"
        message="Are you sure you want to void this quote?"
        confirmLabel="Void"
        variant="danger"
        onConfirm={() => voidMutation.mutate()}
        onClose={() => setConfirmTarget(null)}
      />
    </div>
  );
}

function QuoteDetailSkeleton() {
  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div className="h-7 w-48 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        <div className="h-9 w-32 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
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
