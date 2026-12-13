import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface SupplierPayment {
  id: string; number: string; supplierId: string; billId: string | null;
  date: string; amount: string; paymentMethod: string;
  reference: string | null; notes: string | null;
}

interface Supplier { id: string; name: string; }

interface Bill { id: string; supplierId: string; number: string; total: string; amountPaid: string; }

const PAYMENT_METHODS = ["cash", "check", "bank_transfer", "credit_card", "debit_card", "mobile_money"];

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function SupplierPaymentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ supplierId: "", billId: "", date: new Date().toISOString().split("T")[0], amount: "", paymentMethod: "bank_transfer", reference: "", notes: "" });

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["supplier-payments"],
    queryFn: async () => { const { data } = await api.get("/supplier-payments"); return data.data as SupplierPayment[]; },
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const { data: bills = [] } = useQuery({
    queryKey: ["bills"],
    queryFn: async () => { const { data } = await api.get("/bills"); return data.data as Bill[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => {
      const payload: Record<string, unknown> = { ...d };
      if (!payload.billId) payload.billId = null;
      return api.post("/supplier-payments", payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["supplier-payments"] }); setShowForm(false); setForm({ supplierId: "", billId: "", date: new Date().toISOString().split("T")[0], amount: "", paymentMethod: "bank_transfer", reference: "", notes: "" }); toast.success("Payment recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<SupplierPayment>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <Link to={`/supplier-payments/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    {
      id: "supplier",
      header: "Supplier",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{suppliers.find((s) => s.id === row.original.supplierId)?.name ?? row.original.supplierId.slice(0, 8)}</span>,
    },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.amount)}</span> },
    { accessorKey: "paymentMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.paymentMethod.replace("_", " ")}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{row.original.reference || "—"}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Supplier Payments" subtitle="Track payments made to suppliers."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Record Payment</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="supplier-payments"
        title="All payments"
        subtitle="Search, sort, and export payments"
        columns={columns}
        data={payments}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No payments yet"
        emptyDescription="Supplier payments will appear here once recorded."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Record Payment</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Payment"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.supplierId || !form.amount || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Record Payment"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Supplier</label>
            <select value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value, billId: "" }))} className="select" required>
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" required />
          </div>
          <div>
            <label className="label">Amount</label>
            <input type="number" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" step="0.01" min="0" />
          </div>
          <div>
            <label className="label">Payment Method</label>
            <select value={form.paymentMethod} onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="select">
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m.replace("_", " ")}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Bill (optional)</label>
            <select value={form.billId} onChange={(e) => setForm((p) => ({ ...p, billId: e.target.value }))} className="select">
              <option value="">No specific bill</option>
              {bills.filter((b) => b.supplierId === form.supplierId).map((b) => <option key={b.id} value={b.id}>{b.number} — {fmt(b.total)} (paid {fmt(b.amountPaid)})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Reference (optional)</label>
            <input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" placeholder="Check # / Ref" />
          </div>
          <div className="col-span-2">
            <label className="label">Notes (optional)</label>
            <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
