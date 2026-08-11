import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2 } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";

interface BankAccount {
  id: string; name: string; bankName: string; accountNumber: string;
  code: string; currency: string; currentBalance: string;
  openingBalance: string; isActive: boolean;
}

interface BankTransaction {
  id: string; number: string; date: string; type: string;
  description: string | null; payee: string | null;
  reference: string | null; amount: string; balance: string;
  reconciled: boolean;
}

const fmt = (n: string, c: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: c });

const txTypeColors: Record<string, string> = {
  deposit: "text-green-600", withdrawal: "text-red-600",
  transfer: "text-blue-600", fee: "text-amber-600", interest: "text-green-600",
};

export function BankAccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [showTxForm, setShowTxForm] = useState(false);
  const [txForm, setTxForm] = useState({ type: "deposit", date: new Date().toISOString().split("T")[0], amount: "", description: "", reference: "", payee: "" });

  const { data: account, isLoading, error } = useQuery({
    queryKey: ["bank-account", id],
    queryFn: async () => { const { data } = await api.get(`/bank-accounts/${id}`); return data.data as BankAccount; },
    enabled: !!id,
  });

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: ["bank-account-transactions", id],
    queryFn: async () => { const { data } = await api.get(`/bank-accounts/${id}/transactions`); return data.data as BankTransaction[]; },
    enabled: !!id,
  });

  const createTxMutation = useMutation({
    mutationFn: async (d: typeof txForm) => api.post("/bank-accounts/transactions", { ...d, bankAccountId: id! }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-account", id] }); queryClient.invalidateQueries({ queryKey: ["bank-account-transactions", id] }); setShowTxForm(false); setTxForm({ type: "deposit", date: new Date().toISOString().split("T")[0], amount: "", description: "", reference: "", payee: "" }); toast.success("Transaction created"); },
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

  if (error || !account) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Bank account not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This bank account could not be loaded or does not exist.</p>
          <Link to="/bank-accounts" className="btn-primary">Back to Bank Accounts</Link>
        </div>
      </div>
    );
  }

  const columns: ColumnDef<BankTransaction>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className={`text-sm font-medium capitalize ${txTypeColors[row.original.type] || ""}`}>{row.original.type}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.description || row.original.payee || "—"}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.reference || "—"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className={`text-sm font-mono font-medium ${txTypeColors[row.original.type] || ""}`}>{fmt(row.original.amount, account.currency)}</span> },
    { accessorKey: "balance", header: "Balance", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(row.original.balance, account.currency)}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title={account.name} subtitle={`${account.bankName} · ${account.code}`} />

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Current Balance</p>
          <p className="text-2xl font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(account.currentBalance, account.currency)}</p>
        </div>
        <div className="card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Opening Balance</p>
          <p className="text-lg font-semibold font-mono mt-1" style={{ color: "var(--color-text-secondary)" }}>{fmt(account.openingBalance, account.currency)}</p>
        </div>
        <div className="card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <div className="mt-1"><StatusBadge status={account.isActive ? "active" : "inactive"} /></div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Account Name</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{account.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Bank Name</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{account.bankName}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Account Number</p>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{account.accountNumber || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Code</p>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{account.code}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Currency</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{account.currency}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Active</p>
            <p className="text-sm" style={{ color: account.isActive ? "var(--color-success)" : "var(--color-text-muted)" }}>{account.isActive ? "Yes" : "No"}</p>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Transactions</h3>
          <button className="btn-secondary text-xs" onClick={() => setShowTxForm(true)}>New Transaction</button>
        </div>
        <AdvancedDataTable
          columns={columns}
          data={transactions}
          isLoading={txLoading}
          pageSize={10}
          emptyTitle="No transactions yet"
          emptyDescription="Transactions will appear here once created."
        />
      </div>

      <ModalV2 open={showTxForm} onClose={() => setShowTxForm(false)} title="New Transaction"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowTxForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createTxMutation.mutate(txForm)} disabled={!txForm.date || !txForm.amount || Number(txForm.amount) <= 0 || createTxMutation.isPending}>
              {createTxMutation.isPending ? "Saving..." : "Create"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Type</label>
            <select className="input" value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="transfer">Transfer</option>
              <option value="fee">Fee</option>
              <option value="interest">Interest</option>
            </select>
          </div>
          <div>
            <label className="label">Amount ({account?.currency})</label>
            <input type="number" className="input" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} placeholder="0.00" step="0.01" min="0" />
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} required />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} placeholder="Optional" />
          </div>
          <div>
            <label className="label">Payee</label>
            <input className="input" value={txForm.payee} onChange={(e) => setTxForm({ ...txForm, payee: e.target.value })} placeholder="Optional" />
          </div>
          <div>
            <label className="label">Reference</label>
            <input className="input" value={txForm.reference} onChange={(e) => setTxForm({ ...txForm, reference: e.target.value })} placeholder="Optional" />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
