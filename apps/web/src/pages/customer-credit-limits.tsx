import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface CustomerCreditLimit {
  id: string;
  code: string;
  name: string;
  creditLimit: string;
  outstandingBalance: string;
}

export function CustomerCreditLimitsPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creditLimit, setCreditLimit] = useState("0");
  const [showModal, setShowModal] = useState(false);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["customer-credit-limits"],
    queryFn: async () => { const { data } = await api.get("/customer-credit-limits"); return data.data as CustomerCreditLimit[]; },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, creditLimit }: { id: string; creditLimit: string }) => api.put(`/customer-credit-limits/${id}`, { creditLimit }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-credit-limits"] }); setShowModal(false); setEditingId(null); toast.success("Credit limit updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: CustomerCreditLimit) {
    setEditingId(row.id);
    setCreditLimit(row.creditLimit);
    setShowModal(true);
  }

  const columns: ColumnDef<CustomerCreditLimit>[] = [
    { accessorKey: "code", header: "Code" },
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "creditLimit",
      header: "Credit Limit",
      cell: ({ row }) => <span className="text-sm font-medium">{Number(row.original.creditLimit).toLocaleString()}</span>,
    },
    {
      accessorKey: "outstandingBalance",
      header: "Outstanding",
      cell: ({ row }) => <span className="text-sm">{Number(row.original.outstandingBalance).toLocaleString()}</span>,
    },
    {
      id: "utilization",
      header: "Utilization",
      cell: ({ row }) => {
        const limit = Number(row.original.creditLimit);
        const outstanding = Number(row.original.outstandingBalance);
        const pct = limit > 0 ? Math.round((outstanding / limit) * 100) : 0;
        const color = pct > 90 ? "text-danger-600" : pct > 70 ? "text-warning-600" : "text-success-600";
        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700">
              <div className={`h-full rounded-full ${pct > 90 ? "bg-danger-500" : pct > 70 ? "bg-warning-500" : "bg-success-500"}`} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <span className={`text-xs font-medium ${color}`}>{pct}%</span>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <button className="text-xs text-brand-600 hover:underline" onClick={() => handleEdit(row.original)}>Edit Limit</button>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Customer Credit Limits" subtitle="Manage credit limits and monitor outstanding balances" />
      <div className="card">
        <AdvancedDataTable columns={columns} data={rows} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No customers" emptyDescription="Create customers to manage credit limits." />
      </div>
      <ModalV2 open={showModal} onClose={() => setShowModal(false)} title="Edit Credit Limit"
        footer={<><button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn-primary" onClick={() => editingId && updateMutation.mutate({ id: editingId, creditLimit })}>Save</button></>}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Credit Limit</label>
            <input type="number" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="input" min="0" step="0.01" />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
