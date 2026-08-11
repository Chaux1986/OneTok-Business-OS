import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface InvoiceLine {
  id: string; description: string; quantity: string; unitPrice: string;
  discount: string; taxRate: string; subtotal: string; taxAmount: string; total: string;
}

interface Invoice {
  id: string; number: string; customerId: string; date: string;
  dueDate: string; status: string; subtotal: string; taxAmount: string;
  total: string; amountPaid: string; currency: string; description: string | null;
  reference: string | null; lines: InvoiceLine[];
}

interface Customer {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; taxNumber: string | null;
}

const fmt = (n: string, c: string = "PGK") => Number(n).toLocaleString("en-PG", { style: "currency", currency: c });

export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: invoice, isLoading, error } = useQuery({
    queryKey: ["invoice", id],
    queryFn: async () => { const { data } = await api.get(`/invoices/${id}`); return data.data as Invoice; },
    enabled: !!id,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  if (isLoading) return <InvoiceDetailSkeleton />;

  if (error || !invoice) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Invoice not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This invoice could not be loaded or does not exist.</p>
          <Link to="/invoices" className="btn-primary">Back to Invoices</Link>
        </div>
      </div>
    );
  }

  const customer = customers.find((c) => c.id === invoice.customerId);
  const balanceDue = (Number(invoice.total) - Number(invoice.amountPaid)).toFixed(2);

  return (
    <div className="page-container">
      <div className="no-print">
        <PageHeaderV2 title={`Invoice ${invoice.number}`} subtitle=""
          actions={
            <button onClick={() => window.print()} className="btn-primary">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
              </svg>
              Print
            </button>
          }
        />
      </div>

      <div className="card print-card p-8 sm:p-10">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-brand-bg)" }}>
                <svg className="w-5 h-5" style={{ color: "var(--color-brand)" }} viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 2 L18 10 L10 18 L2 10 Z" />
                </svg>
              </div>
              <span className="text-lg font-bold tracking-tight" style={{ color: "var(--color-text)" }}>ONETOK LEDGER</span>
            </div>
            <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>Invoice #{invoice.number}</p>
          </div>
          <div className="text-left sm:text-right">
            <h2 className="text-2xl font-bold mb-1" style={{ color: "var(--color-text)" }}>INVOICE</h2>
            <StatusBadge status={invoice.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-10">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Bill To</h3>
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
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Invoice Details</h3>
            <div className="text-sm space-y-1" style={{ color: "var(--color-text)" }}>
              <div className="flex justify-between sm:justify-end gap-4">
                <span style={{ color: "var(--color-text-secondary)" }}>Date:</span>
                <span>{invoice.date}</span>
              </div>
              <div className="flex justify-between sm:justify-end gap-4">
                <span style={{ color: "var(--color-text-secondary)" }}>Due Date:</span>
                <span>{invoice.dueDate}</span>
              </div>
              {invoice.reference && (
                <div className="flex justify-between sm:justify-end gap-4">
                  <span style={{ color: "var(--color-text-secondary)" }}>Reference:</span>
                  <span>{invoice.reference}</span>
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
              <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Tax</th>
              <th className="py-3 pl-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line) => (
              <tr key={line.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-3 pr-4" style={{ color: "var(--color-text)" }}>{line.description}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{Number(line.quantity).toFixed(2)}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text)" }}>{fmt(line.unitPrice, invoice.currency)}</td>
                <td className="py-3 px-4 text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{line.taxRate}%</td>
                <td className="py-3 pl-4 text-right font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(line.total, invoice.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2">
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Subtotal</span>
              <span className="font-mono">{fmt(invoice.subtotal, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Tax Total</span>
              <span className="font-mono">{fmt(invoice.taxAmount, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
              <span>Grand Total</span>
              <span className="font-mono">{fmt(invoice.total, invoice.currency)}</span>
            </div>
            {Number(invoice.amountPaid) > 0 && (
              <div className="flex justify-between text-sm" style={{ color: "var(--color-success)" }}>
                <span>Amount Paid</span>
                <span className="font-mono">-{fmt(invoice.amountPaid, invoice.currency)}</span>
              </div>
            )}
            {Number(balanceDue) > 0 && (
              <div className="flex justify-between text-sm font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
                <span>Balance Due</span>
                <span className="font-mono">{fmt(balanceDue, invoice.currency)}</span>
              </div>
            )}
          </div>
        </div>

        {invoice.description && (
          <div className="mt-8 pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Notes</h3>
            <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--color-text-secondary)" }}>{invoice.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function InvoiceDetailSkeleton() {
  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div className="h-7 w-48 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        <div className="h-9 w-24 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
      </div>
      <div className="card p-8 sm:p-10 space-y-8">
        <div className="flex justify-between">
          <div className="space-y-2">
            <div className="h-6 w-40 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
            <div className="h-4 w-24 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          </div>
          <div className="h-8 w-28 rounded animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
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
