import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface PaymentSchedule {
  id: string; payeeType: string; payeeName: string;
  amount: string; reference: string | null;
  frequency: string; nextDate: string; status: string;
  totalPaid: string; lastPaidDate: string | null;
}

export function PaymentSchedulesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [form, setForm] = useState({ payeeType: "supplier", payeeName: "", amount: "", reference: "", frequency: "monthly", nextDate: "", endDate: "", notes: "" });

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ["payment-schedules"],
    queryFn: async () => { const { data } = await api.get("/payment-schedules"); return data.data as PaymentSchedule[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/payment-schedules", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payment-schedules"] }); setShowForm(false); setForm({ payeeType: "supplier", payeeName: "", amount: "", reference: "", frequency: "monthly", nextDate: "", endDate: "", notes: "" }); toast.success("Schedule created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/payment-schedules/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payment-schedules"] }); setDeletingId(null); toast.success("Schedule deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const markPaidMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/payment-schedules/${id}/mark-paid`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["payment-schedules"] }); setPayingId(null); toast.success("Marked as paid"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<PaymentSchedule>[] = [
    { accessorKey: "payeeName", header: "Payee" },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "frequency", header: "Frequency", cell: ({ row }) => <span className="text-sm capitalize">{row.original.frequency}</span> },
    { accessorKey: "nextDate", header: "Next Payment", cell: ({ row }) => <span className="text-sm font-mono">{row.original.nextDate}</span> },
    { accessorKey: "totalPaid", header: "Total Paid", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.totalPaid).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        <button className="text-xs text-success-600 hover:underline" onClick={() => setPayingId(row.original.id)}>Mark Paid</button>
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Payment Schedules" subtitle="Manage recurring payments"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Schedule</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={schedules} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No schedules" emptyDescription="Create a payment schedule for recurring expenses."
        />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Payment Schedule"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.payeeName || !form.amount || !form.nextDate}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Payee Type</label><select value={form.payeeType} onChange={(e) => setForm((p) => ({ ...p, payeeType: e.target.value }))} className="input"><option value="supplier">Supplier</option><option value="employee">Employee</option><option value="other">Other</option></select></div>
          <div><label className="label">Payee Name</label><input value={form.payeeName} onChange={(e) => setForm((p) => ({ ...p, payeeName: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Amount</label><input value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" /></div>
          <div><label className="label">Frequency</label><select value={form.frequency} onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))} className="input"><option value="weekly">Weekly</option><option value="fortnightly">Fortnightly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></div>
          <div><label className="label">Next Date</label><input type="date" value={form.nextDate} onChange={(e) => setForm((p) => ({ ...p, nextDate: e.target.value }))} className="input" /></div>
          <div><label className="label">End Date</label><input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Reference</label><input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Schedule" message="Are you sure?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
      <ConfirmDialog open={!!payingId} onClose={() => setPayingId(null)} title="Mark as Paid" variant="primary" message="Mark this payment as paid and calculate the next payment date?" confirmLabel="Mark Paid" onConfirm={() => { if (payingId) markPaidMutation.mutate(payingId); }} />
    </div>
  );
}
