import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface BankTransaction {
  id: string; number: string; date: string; type: string;
  description: string | null; payee: string | null;
  reference: string | null; amount: string; balance: string;
  reconciled: boolean;
}

interface ReconciliationEntry {
  id: string; reconciliationId: string;
  bankTransactionId: string; matched: boolean;
  notes: string | null; transaction: BankTransaction | null;
}

interface Reconciliation {
  id: string; number: string; bankAccountId: string;
  accountName: string; accountNumber: string;
  statementDate: string; statementEndBalance: string;
  calculatedBalance: string; difference: string;
  status: string; notes: string | null;
  entries: ReconciliationEntry[];
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

function typeBadgeClass(type: string) {
  switch (type) {
    case "deposit": return "bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400";
    case "withdrawal": return "bg-danger-100 text-danger-700 dark:bg-danger-900/30 dark:text-danger-400";
    case "fee": return "bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400";
    case "interest": return "bg-info-100 text-info-700 dark:bg-info-900/30 dark:text-info-400";
    case "transfer": return "bg-surface-hover text-text-secondary";
    default: return "bg-surface-hover text-text-secondary";
  }
}

export function ReconciliationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const { data: rec, isLoading, error } = useQuery({
    queryKey: ["reconciliation", id],
    queryFn: async () => { const { data } = await api.get(`/reconciliations/${id}`); return data.data as Reconciliation; },
    enabled: !!id,
  });

  const toggleMatchMutation = useMutation({
    mutationFn: async (entryId: string) => api.post(`/reconciliations/${id}/toggle-match`, { entryId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reconciliation", id] }); },
    onError: (err: Error) => toast.error(err.message),
  });

  const matchAllMutation = useMutation({
    mutationFn: async () => api.post(`/reconciliations/${id}/match-all`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reconciliation", id] }); toast.success("All entries marked as matched"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const unmatcheAllMutation = useMutation({
    mutationFn: async () => api.post(`/reconciliations/${id}/unmatch-all`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reconciliation", id] }); toast.success("All entries marked as unmatched"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async () => api.post(`/reconciliations/${id}/complete`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reconciliation", id] }); toast.success("Reconciliation completed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const autoMatchMutation = useMutation({
    mutationFn: async () => api.post(`/reconciliations/${id}/auto-match`),
    onSuccess: (res) => { queryClient.invalidateQueries({ queryKey: ["reconciliation", id] }); toast.success(`Auto-match complete`); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => api.delete(`/reconciliations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reconciliations"] });
      toast.success("Reconciliation deleted");
      navigate("/reconciliations");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !rec) {
    return (
      <div className="page-container">
        <EmptyState title="Reconciliation not found" description="This reconciliation could not be loaded."
          action={<Link to="/reconciliations" className="btn-primary">Back to Reconciliations</Link>}
        />
      </div>
    );
  }

  const totalEntries = rec.entries.length;
  const matchedCount = rec.entries.filter((e) => e.matched).length;
  const unmatchedCount = totalEntries - matchedCount;
  const diff = Number(rec.difference);
  const isBalanced = Math.abs(diff) < 0.01;
  const isDraft = rec.status === "draft";

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`Reconciliation ${rec.number}`}
        subtitle={`${rec.accountName} (${rec.accountNumber}) · ${rec.statementDate}`}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => navigate("/reconciliations")}>Back</button>
            {isDraft && (
              <>
                <button className="btn-ghost text-xs" onClick={() => autoMatchMutation.mutate()} disabled={autoMatchMutation.isPending}>
                  Auto Match
                </button>
                <button className="btn-ghost text-xs" onClick={() => matchAllMutation.mutate()} disabled={matchAllMutation.isPending}>
                  Match All
                </button>
                <button className="btn-ghost text-xs" onClick={() => unmatcheAllMutation.mutate()} disabled={unmatcheAllMutation.isPending}>
                  Unmatch All
                </button>
                <button className="btn-secondary text-xs text-danger-600" onClick={() => setConfirmingDelete(true)}>
                  Delete
                </button>
                <button className="btn-primary" onClick={() => completeMutation.mutate()} disabled={completeMutation.isPending || !isBalanced}>
                  {isBalanced ? "Complete" : "Not Balanced"}
                </button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Statement Balance</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(rec.statementEndBalance)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Calculated Balance</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(rec.calculatedBalance)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Difference</p>
          <p className={`text-xl font-bold font-mono ${isBalanced ? "text-success-600" : "text-danger-600"}`}>{fmt(rec.difference)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <StatusBadge status={rec.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Matched</p>
          <p className="text-xl font-bold text-success-600">{matchedCount} / {totalEntries}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Unmatched</p>
          <p className="text-xl font-bold text-danger-600">{unmatchedCount}</p>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Bank Transactions</h3>
          {!isBalanced && isDraft && (
            <p className="text-xs text-danger-600">Balance must be zero before completing</p>
          )}
        </div>
        {rec.entries.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No unmatched transactions for this account.</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                {isDraft && <th className="w-12 px-4 py-2" />}
                <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Date</th>
                <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Number</th>
                <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Type</th>
                <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Description</th>
                <th className="text-right px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
                <th className="text-center px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Matched</th>
              </tr>
            </thead>
            <tbody>
              {rec.entries.map((entry) => {
                const tx = entry.transaction;
                if (!tx) return null;
                return (
                  <tr key={entry.id} className="border-b transition-colors" style={{ borderColor: "var(--color-border)", backgroundColor: entry.matched ? "var(--color-success-bg)" : "transparent" }}>
                    {isDraft && (
                      <td className="px-4 py-3">
                        <label className="flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={entry.matched}
                            onChange={() => toggleMatchMutation.mutate(entry.id)}
                            className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                          />
                        </label>
                      </td>
                    )}
                    <td className="px-4 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{tx.date}</td>
                    <td className="px-4 py-3 text-sm font-mono" style={{ color: "var(--color-text-muted)" }}>{tx.number}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${typeBadgeClass(tx.type)}`}>{tx.type}</span>
                    </td>
                    <td className="px-4 py-3 text-sm max-w-xs truncate" style={{ color: "var(--color-text)" }}>
                      {tx.description || tx.payee || tx.reference || "—"}
                    </td>
                    <td className={`px-4 py-3 text-sm font-mono text-right ${tx.type === "deposit" || tx.type === "interest" ? "text-success-600" : "text-danger-600"}`}>
                      {tx.type === "deposit" || tx.type === "interest" || tx.type === "transfer_in" ? "+" : "-"}{fmt(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {entry.matched ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-success-600">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                          Matched
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog open={confirmingDelete} onClose={() => setConfirmingDelete(false)} title="Delete Reconciliation" message={`Delete reconciliation ${rec.number}? Only draft reconciliations can be deleted.`} onConfirm={() => deleteMutation.mutate()} isLoading={deleteMutation.isPending} />
    </div>
  );
}
