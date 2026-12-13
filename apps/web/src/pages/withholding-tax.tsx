import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface WhtRecord { id: string; recipientName: string; recipientTaxNumber: string; invoiceNumber: string; grossAmount: string; whtRate: string; whtAmount: string; netAmount: string; transactionDate: string; filingPeriod: string; notes: string; }

export function WithholdingTaxPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<WhtRecord>>({ recipientName: "", recipientTaxNumber: "", invoiceNumber: "", grossAmount: "0", whtRate: "10", transactionDate: new Date().toISOString().split("T")[0], filingPeriod: "", notes: "" });

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["withholding-tax"],
    queryFn: async () => { const { data } = await api.get("/withholding-tax"); return data.data as WhtRecord[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<WhtRecord>) => api.post("/withholding-tax", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["withholding-tax"] }); setShowForm(false); toast.success("WHT record created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/withholding-tax/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["withholding-tax"] }); setDeletingId(null); toast.success("Record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<WhtRecord>[] = [
    { accessorKey: "recipientName", header: "Recipient", cell: ({ row }) => <span className="text-sm font-medium">{row.original.recipientName || "—"}</span> },
    { accessorKey: "invoiceNumber", header: "Invoice", cell: ({ row }) => <span className="text-sm">{row.original.invoiceNumber || "—"}</span> },
    { accessorKey: "grossAmount", header: "Gross", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.grossAmount).toLocaleString()}</span> },
    { accessorKey: "whtRate", header: "Rate", cell: ({ row }) => <span className="text-sm font-mono">{parseFloat(row.original.whtRate).toFixed(1)}%</span> },
    { accessorKey: "whtAmount", header: "WHT", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.whtAmount).toLocaleString()}</span> },
    { accessorKey: "netAmount", header: "Net", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.netAmount).toLocaleString()}</span> },
    { accessorKey: "transactionDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.transactionDate}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Withholding Tax" subtitle="Manage withholding tax records and thresholds."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New WHT</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="withholding-tax"
        title="All withholding tax records"
        subtitle="Search, sort, and export withholding tax records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No WHT records" emptyDescription="Record withholding tax on supplier payments."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Record</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create WHT Record"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Recipient Name</label><input value={form.recipientName || ""} onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))} className="input" /></div>
          <div><label className="label">Recipient TIN</label><input value={form.recipientTaxNumber || ""} onChange={(e) => setForm((p) => ({ ...p, recipientTaxNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Invoice Number</label><input value={form.invoiceNumber || ""} onChange={(e) => setForm((p) => ({ ...p, invoiceNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Gross Amount (PGK)</label><input type="number" step="0.01" value={form.grossAmount} onChange={(e) => setForm((p) => ({ ...p, grossAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">WHT Rate (%)</label><input type="number" step="0.1" value={form.whtRate} onChange={(e) => setForm((p) => ({ ...p, whtRate: e.target.value }))} className="input" /></div>
          <div><label className="label">Transaction Date</label><input type="date" value={form.transactionDate || ""} onChange={(e) => setForm((p) => ({ ...p, transactionDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Filing Period</label><input value={form.filingPeriod || ""} onChange={(e) => setForm((p) => ({ ...p, filingPeriod: e.target.value }))} className="input" placeholder="e.g. 2025-01" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
