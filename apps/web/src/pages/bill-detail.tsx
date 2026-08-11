import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface BillLine {
  id: string;
  description: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  taxRate: string;
  subtotal: string;
  taxAmount: string;
  total: string;
}

interface BillDetail {
  id: string;
  number: string;
  supplierId: string;
  date: string;
  dueDate: string;
  status: string;
  subtotal: string;
  taxAmount: string;
  total: string;
  amountPaid: string;
  currency: string;
  description: string | null;
  supplierReference: string | null;
  lines: BillLine[];
}

interface Supplier {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
}

const fmt = (n: string, c: string = "PGK") => Number(n).toLocaleString("en-PG", {
  style: "currency",
  currency: c,
});

const printStyles = `
@media print {
  body * { visibility: hidden; }
  .bill-print-area, .bill-print-area * { visibility: visible; }
  .bill-print-area { position: absolute; left: 0; top: 0; width: 100%; }
  .no-print { display: none !important; }
  @page { margin: 16mm; }
}
`;

export function BillDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: bill, isLoading, isError } = useQuery({
    queryKey: ["bill", id],
    queryFn: async () => {
      const { data } = await api.get(`/bills/${id}`);
      return data.data as BillDetail;
    },
    enabled: !!id,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const { data } = await api.get("/suppliers");
      return data.data as Supplier[];
    },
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

  if (isError || !bill) {
    return (
      <div className="page-container">
        <div className="text-center py-12">
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Bill not found</h2>
          <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>The bill you are looking for does not exist.</p>
        </div>
      </div>
    );
  }

  const supplier = suppliers.find((s) => s.id === bill.supplierId);
  const balanceDue = Number(bill.total) - Number(bill.amountPaid || "0");

  return (
    <div className="page-container">
      <style>{printStyles}</style>

      <div className="no-print">
        <PageHeaderV2 title={`Bill ${bill.number}`} subtitle=""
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

      <div className="bill-print-area card p-8 sm:p-10">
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
            <p className="mt-1 text-lg font-mono font-medium" style={{ color: "var(--color-brand)" }}>{bill.number}</p>
            {bill.supplierReference && (
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>Supplier Ref: {bill.supplierReference}</p>
            )}
          </div>
          <StatusBadge status={bill.status} />
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>From</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{supplier?.name || "—"}</p>
            {supplier?.code && <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{supplier.code}</p>}
            {supplier?.email && <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{supplier.email}</p>}
            {supplier?.phone && <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{supplier.phone}</p>}
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Bill To</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>Your Company</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Bill Date</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{bill.date}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Due Date</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{bill.dueDate}</p>
          </div>
        </div>

        {bill.description && (
          <div className="mb-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Description</h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{bill.description}</p>
          </div>
        )}

        <table className="w-full text-sm mb-8">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
              <th className="text-left text-xs font-semibold uppercase tracking-wider pb-2 pr-4" style={{ color: "var(--color-text-muted)" }}>Description</th>
              <th className="text-right text-xs font-semibold uppercase tracking-wider pb-2 px-2" style={{ color: "var(--color-text-muted)" }}>Qty</th>
              <th className="text-right text-xs font-semibold uppercase tracking-wider pb-2 px-2" style={{ color: "var(--color-text-muted)" }}>Unit Price</th>
              <th className="text-right text-xs font-semibold uppercase tracking-wider pb-2 px-2" style={{ color: "var(--color-text-muted)" }}>Tax</th>
              <th className="text-right text-xs font-semibold uppercase tracking-wider pb-2 pl-2" style={{ color: "var(--color-text-muted)" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {bill.lines.map((line) => (
              <tr key={line.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-3 pr-4 text-sm" style={{ color: "var(--color-text)" }}>{line.description}</td>
                <td className="py-3 px-2 text-sm text-right" style={{ color: "var(--color-text-secondary)" }}>{line.quantity}</td>
                <td className="py-3 px-2 text-sm text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(line.unitPrice, bill.currency)}</td>
                <td className="py-3 px-2 text-sm text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(line.taxAmount, bill.currency)}</td>
                <td className="py-3 pl-2 text-sm text-right font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(line.total, bill.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-72 space-y-2">
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Subtotal</span>
              <span className="font-mono">{fmt(bill.subtotal, bill.currency)}</span>
            </div>
            <div className="flex justify-between text-sm" style={{ color: "var(--color-text-secondary)" }}>
              <span>Tax Total</span>
              <span className="font-mono">{fmt(bill.taxAmount, bill.currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
              <span>Grand Total</span>
              <span className="font-mono">{fmt(bill.total, bill.currency)}</span>
            </div>
            <div className="flex justify-between text-sm pt-2" style={{ color: "var(--color-text-secondary)" }}>
              <span>Amount Paid</span>
              <span className="font-mono">{fmt(bill.amountPaid || "0", bill.currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2" style={{ color: "var(--color-text)", borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
              <span>Balance Due</span>
              <span className="font-mono">{fmt(String(balanceDue), bill.currency)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
