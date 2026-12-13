import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface AnnualReturn { id: string; returnYear: string; returnType: string; totalRevenue: string; totalExpenses: string; taxableIncome: string; taxLiability: string; taxPaid: string; balanceDue: string; filingDate: string; dueDate: string; status: string; notes: string; }

export function AnnualReturnsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AnnualReturn>>({ returnYear: new Date().getFullYear().toString(), returnType: "corporate", totalRevenue: "0", totalExpenses: "0", taxLiability: "0", taxPaid: "0", dueDate: "", notes: "" });

  const { data: returns = [], isLoading } = useQuery({
    queryKey: ["annual-returns"],
    queryFn: async () => { const { data } = await api.get("/annual-returns"); return data.data as AnnualReturn[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AnnualReturn>) => api.post("/annual-returns", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["annual-returns"] }); setShowForm(false); toast.success("Annual return created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fileMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/annual-returns/${id}/file`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["annual-returns"] }); toast.success("Annual return filed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/annual-returns/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["annual-returns"] }); setDeletingId(null); toast.success("Return deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AnnualReturn>[] = [
    { accessorKey: "returnYear", header: "Year", cell: ({ row }) => <span className="text-sm font-medium">{row.original.returnYear}</span> },
    { accessorKey: "returnType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.returnType}</span> },
    { accessorKey: "taxableIncome", header: "Taxable Income", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.taxableIncome).toLocaleString()}</span> },
    { accessorKey: "taxLiability", header: "Tax Liability", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.taxLiability).toLocaleString()}</span> },
    { accessorKey: "taxPaid", header: "Tax Paid", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.taxPaid).toLocaleString()}</span> },
    { accessorKey: "balanceDue", header: "Balance Due", cell: ({ row }) => <span className={`text-sm font-mono ${parseFloat(row.original.balanceDue) > 0 ? "text-danger-600" : "text-green-600"}`}>PGK {parseFloat(row.original.balanceDue).toLocaleString()}</span> },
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
      <PageHeaderV2 title="Annual Returns" subtitle="Prepare and manage annual return filings."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Return</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="annual-returns"
        title="All returns"
        subtitle="Search, sort, and export returns"
        columns={columns} data={returns} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No annual returns" emptyDescription="File annual tax returns with IRC."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Return</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create Annual Return"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Return Year</label><input type="number" value={form.returnYear} onChange={(e) => setForm((p) => ({ ...p, returnYear: e.target.value }))} className="input" /></div>
          <div><label className="label">Return Type</label><select value={form.returnType || "corporate"} onChange={(e) => setForm((p) => ({ ...p, returnType: e.target.value }))} className="select"><option value="corporate">Corporate</option><option value="individual">Individual</option><option value="partnership">Partnership</option></select></div>
          <div><label className="label">Total Revenue (PGK)</label><input type="number" step="0.01" value={form.totalRevenue} onChange={(e) => setForm((p) => ({ ...p, totalRevenue: e.target.value }))} className="input" /></div>
          <div><label className="label">Total Expenses (PGK)</label><input type="number" step="0.01" value={form.totalExpenses} onChange={(e) => setForm((p) => ({ ...p, totalExpenses: e.target.value }))} className="input" /></div>
          <div><label className="label">Tax Liability (PGK)</label><input type="number" step="0.01" value={form.taxLiability} onChange={(e) => setForm((p) => ({ ...p, taxLiability: e.target.value }))} className="input" /></div>
          <div><label className="label">Tax Paid (PGK)</label><input type="number" step="0.01" value={form.taxPaid} onChange={(e) => setForm((p) => ({ ...p, taxPaid: e.target.value }))} className="input" /></div>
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
