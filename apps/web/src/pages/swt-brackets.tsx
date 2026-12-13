import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface SwtBracket { id: string; minAmount: string; maxAmount: string | null; rate: string; bracketLabel: string; }

export function SwtBracketsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<SwtBracket>>({ minAmount: "0", maxAmount: "", rate: "0", bracketLabel: "" });

  const { data: brackets = [], isLoading } = useQuery({
    queryKey: ["swt-brackets"],
    queryFn: async () => { const { data } = await api.get("/swt-brackets"); return data.data as SwtBracket[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<SwtBracket>) => api.post("/swt-brackets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["swt-brackets"] }); setShowForm(false); toast.success("SWT bracket created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<SwtBracket> & { id: string }) => api.put(`/swt-brackets/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["swt-brackets"] }); setShowForm(false); toast.success("SWT bracket updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/swt-brackets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["swt-brackets"] }); setDeletingId(null); toast.success("Bracket deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<SwtBracket>[] = [
    { accessorKey: "bracketLabel", header: "Label", cell: ({ row }) => <span className="text-sm font-medium">{row.original.bracketLabel}</span> },
    { accessorKey: "minAmount", header: "Min Amount", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.minAmount).toLocaleString()}</span> },
    { accessorKey: "maxAmount", header: "Max Amount", cell: ({ row }) => <span className="text-sm font-mono">{row.original.maxAmount ? `PGK ${parseFloat(row.original.maxAmount).toLocaleString()}` : "Unlimited"}</span> },
    { accessorKey: "rate", header: "Rate", cell: ({ row }) => <span className="text-sm font-mono">{parseFloat(row.original.rate).toFixed(2)}%</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="SWT Brackets" subtitle="Maintain SWT tax brackets and thresholds."
        actions={<button className="btn-primary" onClick={() => { setForm({ minAmount: "0", maxAmount: "", rate: "0", bracketLabel: "" }); setShowForm(true); }}>New Bracket</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="swt-brackets"
        title="All brackets"
        subtitle="Search, sort, and export brackets"
        columns={columns} data={brackets} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No SWT brackets" emptyDescription="Configure salary withholding tax brackets."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ minAmount: "0", maxAmount: "", rate: "0", bracketLabel: "" }); setShowForm(true); }}>Create Bracket</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit SWT Bracket" : "Create SWT Bracket"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Label</label><input value={form.bracketLabel || ""} onChange={(e) => setForm((p) => ({ ...p, bracketLabel: e.target.value }))} className="input" placeholder="e.g. 0 - 10,000" /></div>
          <div><label className="label">Min Amount (PGK)</label><input type="number" step="0.01" value={form.minAmount} onChange={(e) => setForm((p) => ({ ...p, minAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">Max Amount (PGK)</label><input type="number" step="0.01" value={form.maxAmount || ""} onChange={(e) => setForm((p) => ({ ...p, maxAmount: e.target.value }))} className="input" placeholder="Leave empty for unlimited" /></div>
          <div><label className="label">Rate (%)</label><input type="number" step="0.01" value={form.rate} onChange={(e) => setForm((p) => ({ ...p, rate: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
