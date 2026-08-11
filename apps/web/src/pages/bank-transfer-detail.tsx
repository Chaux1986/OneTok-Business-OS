import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface BankAccount { id: string; code: string; name: string; }

interface BankTransfer {
  id: string; number: string; fromBankAccountId: string; toBankAccountId: string;
  date: string; amount: string; description: string | null; reference: string | null;
}

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

const printStyles = `
@media print {
  body * { visibility: hidden; }
  .transfer-print-area, .transfer-print-area * { visibility: visible; }
  .transfer-print-area { position: absolute; left: 0; top: 0; width: 100%; }
  .no-print { display: none !important; }
  @page { margin: 16mm; }
}
`;

export function BankTransferDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const { data: transfer, isLoading, isError } = useQuery({
    queryKey: ["bank-transfer", id],
    queryFn: async () => { const { data } = await api.get(`/bank-transfers/${id}`); return data.data as BankTransfer; },
    enabled: !!id,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as BankAccount[]; },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => api.delete(`/bank-transfers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bank-transfers"] });
      queryClient.invalidateQueries({ queryKey: ["bank-accounts"] });
      toast.success("Transfer deleted");
      navigate("/bank-transfers");
    },
    onError: (err: Error) => toast.error(err.message),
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

  if (isError || !transfer) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Transfer not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This bank transfer could not be loaded or does not exist.</p>
          <Link to="/bank-transfers" className="btn-primary">Back to Transfers</Link>
        </div>
      </div>
    );
  }

  const fromAccount = accounts.find((a) => a.id === transfer.fromBankAccountId);
  const toAccount = accounts.find((a) => a.id === transfer.toBankAccountId);

  return (
    <div className="page-container">
      <style>{printStyles}</style>

      <div className="no-print">
        <PageHeaderV2 title={`Transfer ${transfer.number}`} subtitle=""
          actions={
            <div className="flex gap-2">
              <button onClick={() => setConfirmingDelete(true)} className="btn-secondary text-danger-600">Delete</button>
              <button onClick={() => window.print()} className="btn-primary">Print</button>
            </div>
          }
        />
      </div>

      <div className="transfer-print-area card p-8 sm:p-10">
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
            <p className="mt-1 text-lg font-mono font-medium" style={{ color: "var(--color-brand)" }}>{transfer.number}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>From Account</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{fromAccount ? `${fromAccount.code} — ${fromAccount.name}` : "—"}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>To Account</h3>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{toAccount ? `${toAccount.code} — ${toAccount.name}` : "—"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Date</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{transfer.date}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Reference</h3>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{transfer.reference || "—"}</p>
          </div>
        </div>

        {transfer.description && (
          <div className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Description</h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{transfer.description}</p>
          </div>
        )}

        <div className="flex justify-end pt-6" style={{ borderTopColor: "var(--color-border)", borderTopWidth: 1 }}>
          <div className="w-72">
            <div className="flex justify-between text-base font-semibold" style={{ color: "var(--color-text)" }}>
              <span>Amount</span>
              <span className="font-mono">{fmt(transfer.amount)}</span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog open={confirmingDelete} onClose={() => setConfirmingDelete(false)} title="Delete Transfer" message={`Delete transfer ${transfer.number}? This cannot be undone.`} onConfirm={() => deleteMutation.mutate()} isLoading={deleteMutation.isPending} />
    </div>
  );
}
