import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface Supplier { id: string; name: string; }

interface SupplierPayment {
  id: string; number: string; supplierId: string; billId: string | null;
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
  .payment-print-area, .payment-print-area * { visibility: visible; }
  .payment-print-area { position: absolute; left: 0; top: 0; width: 100%; }
  .no-print { display: none !important; }
  @page { margin: 16mm; }
}
`;

export function SupplierPaymentDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: payment, isLoading, isError } = useQuery({
    queryKey: ["supplier-payment", id],
    queryFn: async () => { const { data } = await api.get(`/supplier-payments/${id}`); return data.data as SupplierPayment; },
    enabled: !!id,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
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

  if (isError || !payment) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Payment not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This payment could not be loaded or does not exist.</p>
          <Link to="/supplier-payments" className="btn-primary">Back to Payments</Link>
        </div>
      </div>
    );
  }

  const supplier = suppliers.find((s) => s.id === payment.supplierId);

  return (
    <div className="page-container">
      <style>{printStyles}</style>

      <div className="no-print">
        <PageHeaderV2 title={`Payment ${payment.number}`} subtitle=""
          actions={
            <button onClick={() => window.print()} className="btn-primary">Print</button>
          }
        />
      </div>

      <div className="payment-print-area card p-8 sm:p-10">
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
            <p className="mt-1 text-lg font-mono font-medium" style={{ color: "var(--color-brand)" }}>{payment.number}</p>
          </div>
          <StatusBadge status="active" />
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Supplier</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{supplier?.name || "—"}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Payment Method</h3>
            <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{PAYMENT_METHOD_LABELS[payment.paymentMethod] || payment.paymentMethod}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Date</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{payment.date}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Reference</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{payment.reference || "—"}</p>
          </div>
        </div>

        {payment.billId && (
          <div className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Bill</h3>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{payment.billId}</p>
          </div>
        )}

        {payment.notes && (
          <div className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Notes</h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{payment.notes}</p>
          </div>
        )}

        <div className="flex justify-end pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
          <div className="w-72">
            <div className="flex justify-between text-base font-semibold" style={{ color: "var(--color-text)" }}>
              <span>Amount Paid</span>
              <span className="font-mono">{fmt(payment.amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
