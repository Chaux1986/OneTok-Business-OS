import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, EmptyState } from "../components/index.js";
import { type ColumnDef } from "@tanstack/react-table";

interface TrialBalanceLine {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  debit: string;
  credit: string;
}

interface Period {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

export function TrialBalancePage() {
  const [periodId, setPeriodId] = useState("");

  const { data: periods = [] } = useQuery({
    queryKey: ["periods"],
    queryFn: async () => {
      const { data } = await api.get("/periods");
      return data.data as Period[];
    },
  });

  const { data: trialBalance, isLoading } = useQuery({
    queryKey: ["trial-balance", periodId],
    queryFn: async () => {
      const { data } = await api.get(`/reports/trial-balance?periodId=${periodId}`);
      return data.data as {
        lines: TrialBalanceLine[];
        totalDebit: string;
        totalCredit: string;
        isBalanced: boolean;
      };
    },
    enabled: !!periodId,
  });

  const columns: ColumnDef<TrialBalanceLine>[] = [
    { accessorKey: "accountCode", header: "Code", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{row.original.accountCode}</span> },
    { accessorKey: "accountName", header: "Account", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.accountName}</span> },
    {
      accessorKey: "accountType",
      header: "Type",
      cell: ({ row }) => <span className="badge-brand">{row.original.accountType}</span>,
    },
    {
      accessorKey: "debit",
      header: "Debit",
      cell: ({ row }) => (
        <div className="text-right">
          <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>
            {Number(row.original.debit) > 0 ? Number(row.original.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : ""}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "credit",
      header: "Credit",
      cell: ({ row }) => (
        <div className="text-right">
          <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>
            {Number(row.original.credit) > 0 ? Number(row.original.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : ""}
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Trial Balance"
        subtitle="Verify that debits equal credits"
      />

      <div className="card mb-4 p-4">
        <label className="label">Select Period</label>
        <select
          value={periodId}
          onChange={(e) => setPeriodId(e.target.value)}
          className="select"
        >
          <option value="">Select a period</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.startDate} to {p.endDate}) [{p.status}]
            </option>
          ))}
        </select>
      </div>

      {!periodId && (
        <EmptyState
          title="Select a period"
          description="Choose an accounting period above to view the trial balance report."
        />
      )}

      {trialBalance && (
        <div className="card">
          <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className={`badge-${trialBalance.isBalanced ? "success" : "danger"}`}>
              {trialBalance.isBalanced ? "Balanced" : "Not Balanced"}
            </span>
          </div>
          <AdvancedDataTable
            columns={columns}
            data={trialBalance.lines}
            searchable={true}
            pageSize={10}
            emptyTitle="No data"
            emptyDescription="No trial balance data available for this period."
          />
          <div className="px-6 py-3 border-t-2" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
            <div className="flex justify-end gap-8 text-sm font-semibold">
              <span>Total Debit: <span className="font-mono">{Number(trialBalance.totalDebit).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
              <span>Total Credit: <span className="font-mono">{Number(trialBalance.totalCredit).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
