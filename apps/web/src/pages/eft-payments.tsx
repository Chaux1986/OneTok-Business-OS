import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface EftPayment {
  id: string; bankAccountId: string; payeeName: string;
  payeeAccountNumber: string; payeeBsb: string | null;
  amount: string; reference: string | null;
  paymentDate: string | null; status: string;
  fileGenerated: boolean; fileName: string | null;
}

export function EftPaymentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ bankAccountId: "", payeeName: "", payeeBankCode: "", payeeAccountNumber: "", payeeBsb: "", amount: "", reference: "", paymentDate: "" });

  const { data: accounts } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as Array<{ id: string; name: string; code: string }>; },
  });

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["eft-payments"],
    queryFn: async () => { const { data } = await api.get("/eft-payments"); return data.data as EftPayment[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/eft-payments", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["eft-payments"] }); setShowForm(false); setForm({ bankAccountId: "", payeeName: "", payeeBankCode: "", payeeAccountNumber: "", payeeBsb: "", amount: "", reference: "", paymentDate: "" }); toast.success("Payment created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/eft-payments/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["eft-payments"] }); setDeletingId(null); toast.success("Payment deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const generateMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/eft-payments/${id}/generate`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["eft-payments"] }); toast.success("EFT file generated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<EftPayment>[] = [
    { accessorKey: "payeeName", header: "Payee" },
    { accessorKey: "payeeAccountNumber", header: "Account" },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm font-mono">{row.original.reference || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "fileGenerated", header: "File", cell: ({ row }) => <span className="text-sm">{row.original.fileGenerated ? "✓ Generated" : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        {!row.original.fileGenerated && <button className="text-xs text-brand-600 hover:underline" onClick={() => generateMutation.mutate(row.original.id)}>Generate</button>}
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="EFT Payments" subtitle="Manage electronic fund transfers"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Payment</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={payments} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No payments" emptyDescription="Create an EFT payment to get started."
        />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New EFT Payment"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.payeeName || !form.payeeAccountNumber || !form.amount}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Bank Account</label><select value={form.bankAccountId} onChange={(e) => setForm((p) => ({ ...p, bankAccountId: e.target.value }))} className="input"><option value="">Select...</option>{(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</select></div>
          <div className="col-span-2"><label className="label">Payee Name</label><input value={form.payeeName} onChange={(e) => setForm((p) => ({ ...p, payeeName: e.target.value }))} className="input" /></div>
          <div><label className="label">Account Number</label><input value={form.payeeAccountNumber} onChange={(e) => setForm((p) => ({ ...p, payeeAccountNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">BSB</label><input value={form.payeeBsb} onChange={(e) => setForm((p) => ({ ...p, payeeBsb: e.target.value }))} className="input" /></div>
          <div><label className="label">Bank Code</label><input value={form.payeeBankCode} onChange={(e) => setForm((p) => ({ ...p, payeeBankCode: e.target.value }))} className="input" /></div>
          <div><label className="label">Amount</label><input value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" /></div>
          <div><label className="label">Reference</label><input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" /></div>
          <div><label className="label">Payment Date</label><input type="date" value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Payment" message="Are you sure?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
