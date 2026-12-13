import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface Period {
  id: string; name: string; startDate: string; endDate: string;
  status: string; isFiscalYear: boolean; closedAt: string | null;
}

export function PeriodsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", startDate: "", endDate: "", isFiscalYear: false });

  const { data: periods = [], isLoading } = useQuery({
    queryKey: ["periods"],
    queryFn: async () => { const { data } = await api.get("/periods"); return data.data as Period[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/periods", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["periods"] }); setShowForm(false); setForm({ name: "", startDate: "", endDate: "", isFiscalYear: false }); toast.success("Period created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const closeMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/periods/${id}/close`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["periods"] }); setClosingId(null); toast.success("Period closed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Period>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}{row.original.isFiscalYear ? <span className="ml-2 text-xs text-brand-600">Fiscal Year</span> : null}</span> },
    { accessorKey: "startDate", header: "Start Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.startDate}</span> },
    { accessorKey: "endDate", header: "End Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.endDate}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${row.original.status === "open" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{row.original.status}</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => row.original.status === "open" ? (
        <div className="flex justify-end">
          <button className="btn-ghost text-xs" onClick={() => setClosingId(row.original.id)}>Close</button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Accounting Periods" subtitle="Manage accounting periods and monitor close status."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Period</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="periods"
        title="All periods"
        subtitle="Search, sort, and export periods"
        columns={columns}
        data={periods}
        isLoading={isLoading}
        searchable={true}
        pageSize={15}
        emptyTitle="No periods yet"
        emptyDescription="Accounting periods will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>New Period</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Accounting Period"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.startDate || !form.endDate || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Create Period"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. July 2026" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" required />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="isFiscalYear" checked={form.isFiscalYear} onChange={(e) => setForm((p) => ({ ...p, isFiscalYear: e.target.checked }))} className="rounded" />
            <label htmlFor="isFiscalYear" className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Fiscal Year Period</label>
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!closingId}
        onClose={() => setClosingId(null)}
        onConfirm={() => closeMutation.mutate(closingId!)}
        title="Close Period"
        message="Are you sure you want to close this period? Once closed, no new journal entries can be posted to this period."
        confirmLabel="Close Period"
      />
    </div>
  );
}
