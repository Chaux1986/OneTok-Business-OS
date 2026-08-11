import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface Budget {
  id: string; name: string; fiscalYear: string; status: string;
  description: string | null; totalLines: number; lineCount: number;
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700", active: "bg-green-100 text-green-700", closed: "bg-blue-100 text-blue-700",
};

export function BudgetsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", fiscalYear: new Date().getFullYear().toString(), description: "" });

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => { const { data } = await api.get("/budgets"); return data.data as Budget[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/budgets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["budgets"] }); setShowForm(false); setForm({ name: "", fiscalYear: new Date().getFullYear().toString(), description: "" }); toast.success("Budget created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/budgets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["budgets"] }); toast.success("Budget deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Budget>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "fiscalYear", header: "Fiscal Year", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{row.original.fiscalYear}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColors[row.original.status] || "bg-gray-100 text-gray-700"}`}>{row.original.status}</span> },
    { accessorKey: "lineCount", header: "Lines", cell: ({ row }) => <span className="text-sm font-mono text-right" style={{ color: "var(--color-text-secondary)" }}>{row.original.lineCount}</span> },
    { accessorKey: "totalLines", header: "Total", cell: ({ row }) => <span className="text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{Number(row.original.totalLines).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <button className="btn-ghost text-xs text-red-500" onClick={(e) => { e.stopPropagation(); if (confirm("Delete this budget?")) deleteMutation.mutate(row.original.id); }}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Budgets" subtitle={`${budgets.length} budgets`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Budget</button>} />

      <AdvancedDataTable
        columns={columns}
        data={budgets}
        isLoading={isLoading}
        searchable={true}
        pageSize={15}
        onRowClick={(row) => navigate(`/budgets/${row.id}`)}
        emptyTitle="No budgets yet"
        emptyDescription="Budgets will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>New Budget</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Budget"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.fiscalYear || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Create Budget"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. FY2027 Budget" required />
          </div>
          <div>
            <label className="label">Fiscal Year</label>
            <input value={form.fiscalYear} onChange={(e) => setForm((p) => ({ ...p, fiscalYear: e.target.value }))} className="input" placeholder="e.g. 2027" maxLength={4} />
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
