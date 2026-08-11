import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Payment { id: string; invoiceId: string; amount: number; method: string; reference: string | null; status: string; paidAt: string | null; }

const emptyForm = { invoiceId: "", amount: "", method: "", reference: "", status: "pending", paidAt: "" };

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["payments"],
    queryFn: async () => { const { data } = await api.get("/payments"); return data.data as Payment[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/payments", { ...d, amount: d.amount || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payments"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Payment created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/payments/${editingId}`, { ...d, amount: d.amount || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payments"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Payment updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/payments/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payments"] }); setDeletingId(null); toast.success("Payment deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Payment) {
    setForm({ invoiceId: row.invoiceId ?? "", amount: String(row.amount ?? ""), method: row.method ?? "", reference: row.reference ?? "", status: row.status, paidAt: row.paidAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Payment>[] = [
    { accessorKey: "invoiceId", header: "Invoice", cell: ({ row }) => <span className="text-sm font-medium">{row.original.invoiceId || "—"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "method", header: "Method", cell: ({ row }) => <span className="text-sm capitalize">{row.original.method || "—"}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm">{row.original.reference || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "paidAt", header: "Paid At", cell: ({ row }) => <span className="text-sm">{row.original.paidAt ? new Date(row.original.paidAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Payments" subtitle={`${payments.length} payments`}
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Payment</button>}
      />
      <AdvancedDataTable columns={columns} data={payments} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No payments" emptyDescription="Record payments received against invoices."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Payment</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Payment" : "Create Payment"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.invoiceId || !form.amount}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Invoice ID</label><input value={form.invoiceId} onChange={(e) => setForm((p) => ({ ...p, invoiceId: e.target.value }))} className="input" /></div>
          <div><label className="label">Amount</label><input type="number" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          <div><label className="label">Method</label><input value={form.method} onChange={(e) => setForm((p) => ({ ...p, method: e.target.value }))} className="input" placeholder="card, bank_transfer, cash..." /></div>
          <div><label className="label">Reference</label><input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="pending">Pending</option><option value="completed">Completed</option><option value="failed">Failed</option></select></div>
          <div className="col-span-2"><label className="label">Paid At</label><input type="datetime-local" value={form.paidAt} onChange={(e) => setForm((p) => ({ ...p, paidAt: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this payment?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
