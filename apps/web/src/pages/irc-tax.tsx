import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface IrcRecord { id: string; filingPeriod: string; filingYear: string; taxType: string; totalTaxable: string; totalTaxPaid: string; totalPenalties: string | null; filingDate: string | null; dueDate: string | null; status: string; notes: string | null; }

export function IrcTaxPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<IrcRecord>>({ filingPeriod: "monthly", filingYear: new Date().getFullYear().toString(), taxType: "swt", totalTaxable: "0", totalTaxPaid: "0", totalPenalties: "", dueDate: "", notes: "" });

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["irc-tax"],
    queryFn: async () => { const { data } = await api.get("/irc-tax"); return data.data as IrcRecord[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<IrcRecord>) => api.post("/irc-tax", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["irc-tax"] }); setShowForm(false); toast.success("IRC record created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fileMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/irc-tax/${id}/file`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["irc-tax"] }); toast.success("IRC record filed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/irc-tax/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["irc-tax"] }); setDeletingId(null); toast.success("Record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<IrcRecord>[] = [
    { accessorKey: "filingPeriod", header: "Period", cell: ({ row }) => <span className="text-sm font-medium capitalize">{row.original.filingPeriod} {row.original.filingYear}</span> },
    { accessorKey: "taxType", header: "Type", cell: ({ row }) => <span className="text-sm uppercase">{row.original.taxType}</span> },
    { accessorKey: "totalTaxable", header: "Taxable Amount", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.totalTaxable).toLocaleString()}</span> },
    { accessorKey: "totalTaxPaid", header: "Tax Paid", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.totalTaxPaid).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        {row.original.status === "draft" && <button onClick={(e) => { e.stopPropagation(); fileMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-blue-600">File</button>}
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="IRC Tax" subtitle="Maintain IRC tax records and rate calculations."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Record</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="irc-tax"
        title="All IRC tax records"
        subtitle="Search, sort, and export IRC tax records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No IRC records" emptyDescription="Create salary withholding tax (SWT) records."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Record</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create IRC Record"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Filing Period</label><select value={form.filingPeriod || "monthly"} onChange={(e) => setForm((p) => ({ ...p, filingPeriod: e.target.value }))} className="select"><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="annually">Annually</option></select></div>
          <div><label className="label">Year</label><input type="number" value={form.filingYear} onChange={(e) => setForm((p) => ({ ...p, filingYear: e.target.value }))} className="input" /></div>
          <div><label className="label">Tax Type</label><select value={form.taxType || "swt"} onChange={(e) => setForm((p) => ({ ...p, taxType: e.target.value }))} className="select"><option value="swt">SWT</option><option value="income_tax">Income Tax</option><option value="gst">GST</option></select></div>
          <div><label className="label">Total Taxable (PGK)</label><input type="number" step="0.01" value={form.totalTaxable} onChange={(e) => setForm((p) => ({ ...p, totalTaxable: e.target.value }))} className="input" /></div>
          <div><label className="label">Total Tax Paid (PGK)</label><input type="number" step="0.01" value={form.totalTaxPaid} onChange={(e) => setForm((p) => ({ ...p, totalTaxPaid: e.target.value }))} className="input" /></div>
          <div><label className="label">Penalties (PGK)</label><input type="number" step="0.01" value={form.totalPenalties || ""} onChange={(e) => setForm((p) => ({ ...p, totalPenalties: e.target.value }))} className="input" /></div>
          <div><label className="label">Due Date</label><input type="date" value={form.dueDate || ""} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
