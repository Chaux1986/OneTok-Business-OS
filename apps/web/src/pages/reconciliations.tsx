import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2 } from "../components/index.js";

interface Reconciliation {
  id: string; number: string; bankAccountId: string;
  statementDate: string; status: string;
  statementEndBalance: string; calculatedBalance: string;
  difference: string; notes?: string;
  completedAt?: string; createdAt: string;
}

interface BankAccount {
  id: string; name: string; accountNumber: string; currentBalance: string;
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

export function ReconciliationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ bankAccountId: "", statementDate: "", statementEndBalance: "", notes: "" });

  const { data: reconciliations = [], isLoading } = useQuery({
    queryKey: ["reconciliations"],
    queryFn: async () => { const { data } = await api.get("/reconciliations"); return data.data as Reconciliation[]; },
  });

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as BankAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/reconciliations", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["reconciliations"] }); setShowForm(false); setForm({ bankAccountId: "", statementDate: "", statementEndBalance: "", notes: "" }); toast.success("Reconciliation started"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Reconciliation>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "statementDate", header: "Statement Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.statementDate}</span> },
    { accessorKey: "statementEndBalance", header: "End Balance", cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.statementEndBalance)}</span> },
    { accessorKey: "calculatedBalance", header: "Calculated", cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.calculatedBalance)}</span> },
    {
      accessorKey: "difference",
      header: "Difference",
      cell: ({ row }) => {
        const diff = Number(row.original.difference);
        return <span className={`text-sm font-mono ${Math.abs(diff) < 0.01 ? "text-success-600" : "text-danger-600"}`}>{fmt(row.original.difference)}</span>;
      },
    },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Bank Reconciliations" subtitle="Create, review, and manage reconciliations."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Reconciliation</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="reconciliations"
            title="All reconciliations"
            subtitle="Search, sort, and export reconciliations"
            columns={columns}
            data={reconciliations}
            searchable={true}
            pageSize={10}
            onRowClick={(row) => navigate(`/reconciliations/${row.id}`)}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Start Reconciliation"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.bankAccountId || !form.statementDate || !form.statementEndBalance}>
              Start
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Bank Account</label>
            <select value={form.bankAccountId} onChange={(e) => setForm((p) => ({ ...p, bankAccountId: e.target.value }))} className="input">
              <option value="">Select account...</option>
              {bankAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({a.accountNumber}) — {fmt(a.currentBalance)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Statement Date</label>
            <input type="date" value={form.statementDate} onChange={(e) => setForm((p) => ({ ...p, statementDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Statement Ending Balance</label>
            <input value={form.statementEndBalance} onChange={(e) => setForm((p) => ({ ...p, statementEndBalance: e.target.value }))} className="input" placeholder="0.00" />
          </div>
          <div className="col-span-2">
            <label className="label">Notes (optional)</label>
            <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
