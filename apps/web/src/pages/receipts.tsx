import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface Receipt {
  id: string; number: string; customerId: string; invoiceId: string | null;
  date: string; amount: string; paymentMethod: string;
  reference: string | null; notes: string | null;
}

interface Customer { id: string; name: string; }

const PAYMENT_METHODS = ["cash", "check", "bank_transfer", "credit_card", "debit_card", "mobile_money"];

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function ReceiptsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customerId: "", invoiceId: "", date: new Date().toISOString().split("T")[0], amount: "", paymentMethod: "cash", reference: "", notes: "" });

  const { data: receipts = [], isLoading } = useQuery({
    queryKey: ["receipts"],
    queryFn: async () => { const { data } = await api.get("/receipts"); return data.data as Receipt[]; },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/receipts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["receipts"] }); setShowForm(false); setForm({ customerId: "", invoiceId: "", date: new Date().toISOString().split("T")[0], amount: "", paymentMethod: "cash", reference: "", notes: "" }); toast.success("Receipt recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Receipt>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <Link to={`/receipts/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{customers.find((c) => c.id === row.original.customerId)?.name ?? row.original.customerId.slice(0, 8)}</span>,
    },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.amount)}</span> },
    { accessorKey: "paymentMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.paymentMethod.replace("_", " ")}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{row.original.reference || "—"}</span> },
  ];

  const totalReceived = receipts.reduce((s, r) => s + Number(r.amount || 0), 0);
  const methods = new Set(receipts.map((r) => r.paymentMethod)).size;
  const thisMonth = receipts.filter((r) => (r.date || "").slice(0, 7) === new Date().toISOString().slice(0, 7)).length;

  return (
    <div className="page-container">
      <PageHeaderV2 title="Receipts" subtitle="Record money received and keep customer payments traceable."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Record Receipt</button>} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total received", value: `PGK ${totalReceived.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: `${receipts.length} receipts`, tone: "text-slate-900 dark:text-slate-100" },
          { label: "This month", value: String(thisMonth), note: "Receipts this month", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Payment methods", value: String(methods), note: "Methods in use", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Avg. receipt", value: `PGK ${(receipts.length ? totalReceived / receipts.length : 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: "Per receipt", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable
        columns={columns}
        data={receipts}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="receipts"
        title="All receipts"
        subtitle="Search and manage customer receipts"
        emptyTitle="No receipts yet"
        emptyDescription="Receipts will appear here once recorded."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Record Receipt</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Receipt"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.customerId || !form.amount || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Record Receipt"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="select" required>
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
            <label className="label">Invoice ID (optional)</label>
            <input value={form.invoiceId} onChange={(e) => setForm((p) => ({ ...p, invoiceId: e.target.value }))} className="input" placeholder="Invoice UUID" />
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
