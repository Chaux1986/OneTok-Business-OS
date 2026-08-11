import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface BillingInvoice { id: string; subscriptionId: string; number: string; amount: number; status: string; dueDate: string | null; issuedDate: string | null; }

const emptyForm = { subscriptionId: "", number: "", amount: "", status: "pending", dueDate: "", issuedDate: "" };

export function BillingInvoicesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["billing-invoices"],
    queryFn: async () => { const { data } = await api.get("/billing-invoices"); return data.data as BillingInvoice[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/billing-invoices", { ...d, amount: d.amount || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["billing-invoices"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Invoice created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/billing-invoices/${editingId}`, { ...d, amount: d.amount || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["billing-invoices"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Invoice updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/billing-invoices/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["billing-invoices"] }); setDeletingId(null); toast.success("Invoice deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: BillingInvoice) {
    setForm({ subscriptionId: row.subscriptionId ?? "", number: row.number, amount: String(row.amount ?? ""), status: row.status, dueDate: row.dueDate ?? "", issuedDate: row.issuedDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<BillingInvoice>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-medium font-mono">{row.original.number}</span> },
    { accessorKey: "subscriptionId", header: "Subscription", cell: ({ row }) => <span className="text-sm">{row.original.subscriptionId || "—"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "dueDate", header: "Due Date", cell: ({ row }) => <span className="text-sm">{row.original.dueDate || "—"}</span> },
    { accessorKey: "issuedDate", header: "Issued Date", cell: ({ row }) => <span className="text-sm">{row.original.issuedDate || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Billing Invoices" subtitle={`${invoices.length} invoices`}
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Invoice</button>}
      />
      <AdvancedDataTable columns={columns} data={invoices} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No invoices" emptyDescription="Generate and track subscription invoices."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Invoice</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Invoice" : "Create Invoice"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.number || !form.subscriptionId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Subscription ID</label><input value={form.subscriptionId} onChange={(e) => setForm((p) => ({ ...p, subscriptionId: e.target.value }))} className="input" /></div>
          <div><label className="label">Number</label><input value={form.number} onChange={(e) => setForm((p) => ({ ...p, number: e.target.value }))} className="input" /></div>
          <div><label className="label">Amount</label><input type="number" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="pending">Pending</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></div>
          <div><label className="label">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Issued Date</label><input type="date" value={form.issuedDate} onChange={(e) => setForm((p) => ({ ...p, issuedDate: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this invoice?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
