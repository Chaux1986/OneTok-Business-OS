import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface PettyCashFund {
  id: string; name: string; custodian: string;
  openingBalance: string; currentBalance: string;
  currency: string; isActive: boolean;
}

export function PettyCashPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedFundId, setSelectedFundId] = useState<string | null>(null);
  const [showTxForm, setShowTxForm] = useState(false);
  const [txForm, setTxForm] = useState({ fundId: "", date: "", type: "withdrawal", description: "", category: "", amount: "", receiptReference: "" });
  const [form, setForm] = useState({ name: "", custodian: "", openingBalance: "0", notes: "" });

  const { data: funds = [], isLoading } = useQuery({
    queryKey: ["petty-cash-funds"],
    queryFn: async () => { const { data } = await api.get("/petty-cash/funds"); return data.data as PettyCashFund[]; },
  });

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: ["petty-cash-transactions", selectedFundId],
    queryFn: async () => { const { data } = await api.get(`/petty-cash/funds/${selectedFundId}/transactions`); return data.data as Array<{ id: string; date: string; type: string; description: string | null; category: string | null; amount: string; receiptReference: string | null }>; },
    enabled: !!selectedFundId,
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/petty-cash/funds", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["petty-cash-funds"] }); setShowForm(false); setForm({ name: "", custodian: "", openingBalance: "0", notes: "" }); toast.success("Fund created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/petty-cash/funds/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["petty-cash-funds"] }); setDeletingId(null); toast.success("Fund deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addTxMutation = useMutation({
    mutationFn: async (d: typeof txForm) => api.post("/petty-cash/transactions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["petty-cash-transactions", selectedFundId] }); queryClient.invalidateQueries({ queryKey: ["petty-cash-funds"] }); setShowTxForm(false); setTxForm({ fundId: selectedFundId || "", date: "", type: "withdrawal", description: "", category: "", amount: "", receiptReference: "" }); toast.success("Transaction added"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fundColumns: ColumnDef<PettyCashFund>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "custodian", header: "Custodian" },
    { accessorKey: "currentBalance", header: "Balance", cell: ({ row }) => <span className="text-sm font-mono font-bold">{Number(row.original.currentBalance).toLocaleString()} {row.original.currency}</span> },
    { accessorKey: "isActive", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        <button className="text-xs text-brand-600 hover:underline" onClick={() => { setSelectedFundId(row.original.id); setTxForm((p) => ({ ...p, fundId: row.original.id })); }}>Transactions</button>
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  const txColumns: ColumnDef<typeof transactions[0]>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm font-mono">{new Date(row.original.date).toLocaleDateString()}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "\u2014"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className={`text-sm font-mono ${row.original.type === "top_up" ? "text-success-600" : "text-danger-600"}`}>{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "receiptReference", header: "Receipt", cell: ({ row }) => <span className="text-sm font-mono">{row.original.receiptReference || "\u2014"}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Petty Cash" subtitle="Manage petty cash funds"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Fund</button>}
      />
      <div className="card">
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Funds</h3>
        </div>
        <AdvancedDataTable columns={fundColumns} data={funds} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No funds" emptyDescription="Create a petty cash fund to track cash expenses."
        />
      </div>
      {selectedFundId && (
        <div className="card mt-4">
          <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
            <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Transactions</h3>
            <button className="btn-primary text-xs" onClick={() => setShowTxForm(true)}>Add Transaction</button>
          </div>
          <AdvancedDataTable columns={txColumns} data={transactions} isLoading={txLoading} searchable={false} pageSize={10}
            emptyTitle="No transactions" emptyDescription="Add a transaction to this fund."
          />
        </div>
      )}
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Petty Cash Fund"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.custodian}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Fund Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Custodian</label><input value={form.custodian} onChange={(e) => setForm((p) => ({ ...p, custodian: e.target.value }))} className="input" /></div>
          <div><label className="label">Opening Balance</label><input value={form.openingBalance} onChange={(e) => setForm((p) => ({ ...p, openingBalance: e.target.value }))} className="input" placeholder="0.00" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ModalV2 open={showTxForm} onClose={() => setShowTxForm(false)} title="Add Transaction"
        footer={<><button className="btn-secondary" onClick={() => setShowTxForm(false)}>Cancel</button><button className="btn-primary" onClick={() => addTxMutation.mutate(txForm)} disabled={!txForm.date || !txForm.amount}>Add</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Date</label><input type="date" value={txForm.date} onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><select value={txForm.type} onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value }))} className="input"><option value="top_up">Top Up</option><option value="withdrawal">Withdrawal</option><option value="reimbursement">Reimbursement</option></select></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={txForm.description} onChange={(e) => setTxForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Category</label><input value={txForm.category} onChange={(e) => setTxForm((p) => ({ ...p, category: e.target.value }))} className="input" /></div>
          <div><label className="label">Amount</label><input value={txForm.amount} onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" /></div>
          <div className="col-span-2"><label className="label">Receipt Reference</label><input value={txForm.receiptReference} onChange={(e) => setTxForm((p) => ({ ...p, receiptReference: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Fund" message="Are you sure you want to delete this fund? All transactions will also be removed." onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
