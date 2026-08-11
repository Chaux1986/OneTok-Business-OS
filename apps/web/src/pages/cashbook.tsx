import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog, StatusBadge } from "../components/index.js";

interface CashbookEntry {
  id: string; date: string; type: string;
  description: string | null; category: string | null;
  payee: string | null; amount: string;
  paymentMethod: string | null; reference: string | null;
  reconciled: boolean;
}

export function CashbookPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ date: "", type: "receipt", description: "", category: "", payee: "", amount: "", paymentMethod: "cash", reference: "" });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["cashbook"],
    queryFn: async () => { const { data } = await api.get("/cashbook"); return data.data as CashbookEntry[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/cashbook", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cashbook"] }); setShowForm(false); setForm({ date: "", type: "receipt", description: "", category: "", payee: "", amount: "", paymentMethod: "cash", reference: "" }); toast.success("Entry created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/cashbook/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cashbook"] }); setDeletingId(null); toast.success("Entry deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<CashbookEntry>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm font-mono">{new Date(row.original.date).toLocaleDateString()}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "payee", header: "Payee", cell: ({ row }) => <span className="text-sm">{row.original.payee || "—"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className={`text-sm font-mono ${row.original.type === "receipt" ? "text-success-600" : "text-danger-600"}`}>{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "paymentMethod", header: "Method", cell: ({ row }) => <span className="text-sm">{row.original.paymentMethod || "—"}</span> },
    { accessorKey: "reconciled", header: "Reconciled", cell: ({ row }) => <StatusBadge status={row.original.reconciled ? "reconciled" : "pending"} /> },
    { id: "actions", header: "", cell: ({ row }) => <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Cashbook" subtitle="Track cash receipts and payments"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>Add Entry</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={entries} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No entries" emptyDescription="Add a cash entry to get started."
        />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Add Cash Entry"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.date || !form.amount}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Date</label><input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="input"><option value="receipt">Receipt</option><option value="payment">Payment</option><option value="transfer">Transfer</option></select></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Category</label><input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="input" /></div>
          <div><label className="label">Payee</label><input value={form.payee} onChange={(e) => setForm((p) => ({ ...p, payee: e.target.value }))} className="input" /></div>
          <div><label className="label">Amount</label><input value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" /></div>
          <div><label className="label">Payment Method</label><select value={form.paymentMethod} onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="input"><option value="cash">Cash</option><option value="cheque">Cheque</option><option value="bank_transfer">Bank Transfer</option><option value="credit_card">Credit Card</option></select></div>
          <div className="col-span-2"><label className="label">Reference</label><input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Entry" message="Are you sure?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
