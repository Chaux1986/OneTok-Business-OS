import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog, EmptyState } from "../components/index.js";

interface BankStatement {
  id: string; bankAccountId: string; statementDate: string;
  endingBalance: string; totalDeposits: string; totalWithdrawals: string;
  fileName: string | null; status: string;
}

export function BankStatementsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ bankAccountId: "", statementDate: "", endingBalance: "", totalDeposits: "0", totalWithdrawals: "0" });

  const { data: accounts } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as Array<{ id: string; name: string; code: string }>; },
  });

  const { data: statements = [], isLoading } = useQuery({
    queryKey: ["bank-statements"],
    queryFn: async () => { const { data } = await api.get("/bank-statements"); return data.data as BankStatement[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bank-statements", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-statements"] }); setShowForm(false); setForm({ bankAccountId: "", statementDate: "", endingBalance: "", totalDeposits: "0", totalWithdrawals: "0" }); toast.success("Statement uploaded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bank-statements/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-statements"] }); setDeletingId(null); toast.success("Statement deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<BankStatement>[] = [
    { accessorKey: "statementDate", header: "Date", cell: ({ row }) => <span className="text-sm font-mono">{new Date(row.original.statementDate).toLocaleDateString()}</span> },
    { accessorKey: "endingBalance", header: "Ending Balance", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.endingBalance).toLocaleString()}</span> },
    { accessorKey: "totalDeposits", header: "Deposits", cell: ({ row }) => <span className="text-sm font-mono text-success-600">{Number(row.original.totalDeposits).toLocaleString()}</span> },
    { accessorKey: "totalWithdrawals", header: "Withdrawals", cell: ({ row }) => <span className="text-sm font-mono text-danger-600">{Number(row.original.totalWithdrawals).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        <button className="text-xs text-brand-600 hover:underline" onClick={() => navigate(`/bank-statements/${row.original.id}`)}>View</button>
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Bank Statements" subtitle="Upload and manage bank statements"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>Upload Statement</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={statements} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No statements" emptyDescription="Upload a bank statement to begin reconciliation."
        />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Upload Bank Statement"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.bankAccountId || !form.statementDate}>Upload</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Bank Account</label>
            <select value={form.bankAccountId} onChange={(e) => setForm((p) => ({ ...p, bankAccountId: e.target.value }))} className="input">
              <option value="">Select...</option>
              {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Statement Date</label>
            <input type="date" value={form.statementDate} onChange={(e) => setForm((p) => ({ ...p, statementDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Ending Balance</label>
            <input value={form.endingBalance} onChange={(e) => setForm((p) => ({ ...p, endingBalance: e.target.value }))} className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="label">Total Deposits</label>
            <input value={form.totalDeposits} onChange={(e) => setForm((p) => ({ ...p, totalDeposits: e.target.value }))} className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="label">Total Withdrawals</label>
            <input value={form.totalWithdrawals} onChange={(e) => setForm((p) => ({ ...p, totalWithdrawals: e.target.value }))} className="input" placeholder="0.00" />
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Statement" message="Are you sure?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
