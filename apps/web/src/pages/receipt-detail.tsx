import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface Customer { id: string; name: string; }

interface Receipt {
  id: string; number: string; customerId: string; invoiceId: string | null;
  date: string; amount: string; paymentMethod: string;
  reference: string | null; notes: string | null;
}

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash", check: "Check", bank_transfer: "Bank Transfer",
  credit_card: "Credit Card", debit_card: "Debit Card", mobile_money: "Mobile Money",
};

const printStyles = `
@media print {
  body * { visibility: hidden; }
  .receipt-print-area, .receipt-print-area * { visibility: visible; }
  .receipt-print-area { position: absolute; left: 0; top: 0; width: 100%; }
  .no-print { display: none !important; }
  @page { margin: 16mm; }
}
`;

export function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: receipt, isLoading, isError } = useQuery({
    queryKey: ["receipt", id],
    queryFn: async () => { const { data } = await api.get(`/receipts/${id}`); return data.data as Receipt; },
    enabled: !!id,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-8 w-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (isError || !receipt) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Receipt not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This receipt could not be loaded or does not exist.</p>
          <Link to="/receipts" className="btn-primary">Back to Receipts</Link>
        </div>
      </div>
    );
  }

  const customer = customers.find((c) => c.id === receipt.customerId);

  return (
    <div className="page-container">
      <style>{printStyles}</style>

      <div className="no-print">
        <PageHeaderV2 title={`Receipt ${receipt.number}`} subtitle=""
          actions={
            <button onClick={() => window.print()} className="btn-primary">Print</button>
          }
        />
      </div>

      <div className="receipt-print-area card p-8 sm:p-10">
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-brand-bg)" }}>
                <svg className="w-5 h-5" style={{ color: "var(--color-brand)" }} viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 2 L18 10 L10 18 L2 10 Z" />
                </svg>
              </div>
              <span className="text-lg font-bold tracking-tight" style={{ color: "var(--color-text)" }}>ONETOK LEDGER</span>
            </div>
            <p className="mt-1 text-lg font-mono font-medium" style={{ color: "var(--color-brand)" }}>{receipt.number}</p>
          </div>
          <StatusBadge status="active" />
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Customer</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{customer?.name || "—"}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Payment Method</h3>
            <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{PAYMENT_METHOD_LABELS[receipt.paymentMethod] || receipt.paymentMethod}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Date</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{receipt.date}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Reference</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{receipt.reference || "—"}</p>
          </div>
        </div>

        {receipt.invoiceId && (
          <div className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Invoice</h3>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{receipt.invoiceId}</p>
          </div>
        )}

        {receipt.notes && (
          <div className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Notes</h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{receipt.notes}</p>
          </div>
        )}

        <div className="flex justify-end pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
          <div className="w-72">
            <div className="flex justify-between text-base font-semibold" style={{ color: "var(--color-text)" }}>
              <span>Amount Received</span>
              <span className="font-mono">{fmt(receipt.amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
