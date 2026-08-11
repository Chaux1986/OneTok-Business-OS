import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface CreditNote { id: string; number: string; date: string; customerId: string; status: string; total: string; reason: string | null; }

export function CreditNotesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ customerId: "", date: "", reason: "", lines: [{ description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] });

  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Array<{ id: string; name: string; code: string }>; },
  });

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["credit-notes"],
    queryFn: async () => { const { data } = await api.get("/credit-notes"); return data.data as CreditNote[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/credit-notes", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["credit-notes"] }); setShowForm(false); toast.success("Credit note created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/credit-notes/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["credit-notes"] }); setDeletingId(null); toast.success("Credit note deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addLine = () => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] }));
  const removeLine = (i: number) => setForm((p) => ({ ...p, lines: p.lines.filter((_, idx) => idx !== i) }));

  const columns: ColumnDef<CreditNote>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm font-mono">{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <span className="text-sm">{row.original.reason || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Credit Notes" subtitle="Manage credit notes issued to customers"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Credit Note</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={notes} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No credit notes" emptyDescription="Create a credit note to adjust customer invoices." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Credit Note" size="lg"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.customerId || !form.date}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Customer</label><select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="input"><option value="">Select...</option>{(customers || []).map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select></div>
          <div><label className="label">Date</label><input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Reason</label><textarea value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2">
            <div className="flex items-center justify-between mb-2"><label className="label mb-0">Items</label><button className="text-xs text-brand-600 hover:underline" onClick={addLine}>+ Add Item</button></div>
            {form.lines.map((line, i) => (
              <div key={i} className="flex gap-2 mb-2 items-start">
                <input value={line.description} onChange={(e) => { const l = [...form.lines]; l[i] = { ...l[i], description: e.target.value }; setForm((p) => ({ ...p, lines: l })); }} className="input flex-[2]" placeholder="Description" />
                <input value={line.quantity} onChange={(e) => { const l = [...form.lines]; l[i] = { ...l[i], quantity: e.target.value }; setForm((p) => ({ ...p, lines: l })); }} className="input w-16" placeholder="Qty" />
                <input value={line.unitPrice} onChange={(e) => { const l = [...form.lines]; l[i] = { ...l[i], unitPrice: e.target.value }; setForm((p) => ({ ...p, lines: l })); }} className="input w-24" placeholder="Price" />
                <input value={line.taxRate} onChange={(e) => { const l = [...form.lines]; l[i] = { ...l[i], taxRate: e.target.value }; setForm((p) => ({ ...p, lines: l })); }} className="input w-16" placeholder="Tax%" />
                {form.lines.length > 1 && <button className="text-xs text-danger-600 hover:underline mt-2" onClick={() => removeLine(i)}>Remove</button>}
              </div>
            ))}
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
