import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface BankTransfer {
  id: string; number: string; fromBankAccountId: string; toBankAccountId: string;
  date: string; amount: string; description: string | null; reference: string | null;
}

interface BankAccount { id: string; code: string; name: string; }

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function BankTransfersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ fromBankAccountId: "", toBankAccountId: "", date: new Date().toISOString().split("T")[0], amount: "", description: "", reference: "" });

  const { data: transfers = [], isLoading } = useQuery({
    queryKey: ["bank-transfers"],
    queryFn: async () => { const { data } = await api.get("/bank-transfers"); return data.data as BankTransfer[]; },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as BankAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bank-transfers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-transfers"] }); setShowForm(false); setForm({ fromBankAccountId: "", toBankAccountId: "", date: new Date().toISOString().split("T")[0], amount: "", description: "", reference: "" }); toast.success("Transfer recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bank-transfers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-transfers"] }); setDeletingId(null); toast.success("Transfer deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<BankTransfer>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <Link to={`/bank-transfers/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    {
      id: "from",
      header: "From",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{accounts.find((a) => a.id === row.original.fromBankAccountId)?.name ?? row.original.fromBankAccountId.slice(0, 8)}</span>,
    },
    {
      id: "to",
      header: "To",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{accounts.find((a) => a.id === row.original.toBankAccountId)?.name ?? row.original.toBankAccountId.slice(0, 8)}</span>,
    },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.amount)}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{new Date(row.original.date).toLocaleDateString()}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{row.original.reference || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Bank Transfers" subtitle="Record and review transfers between bank accounts."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Transfer</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="bank-transfers"
        title="All transfers"
        subtitle="Search, sort, and export transfers"
        columns={columns}
        data={transfers}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No transfers yet"
        emptyDescription="Bank transfers will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>New Transfer</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Bank Transfer"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.fromBankAccountId || !form.toBankAccountId || !form.amount || form.fromBankAccountId === form.toBankAccountId || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Create Transfer"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">From Account</label>
            <select value={form.fromBankAccountId} onChange={(e) => setForm((p) => ({ ...p, fromBankAccountId: e.target.value }))} className="select" required>
              <option value="">Select account</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">To Account</label>
            <select value={form.toBankAccountId} onChange={(e) => setForm((p) => ({ ...p, toBankAccountId: e.target.value }))} className="select" required>
              <option value="">Select account</option>
              {accounts.filter((a) => a.id !== form.fromBankAccountId).map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" required />
          </div>
          <div>
            <label className="label">Amount</label>
            <input type="number" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" step="0.01" min="0" />
          </div>
          <div className="col-span-2">
            <label className="label">Description (optional)</label>
            <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" placeholder="Transfer description" />
          </div>
          <div className="col-span-2">
            <label className="label">Reference (optional)</label>
            <input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" placeholder="Reference" />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Transfer" message="Are you sure you want to delete this bank transfer?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
