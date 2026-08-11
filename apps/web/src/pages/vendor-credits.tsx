import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface VendorCredit { id: string; number: string; date: string; supplierId: string; status: string; total: string; reason: string | null; }

export function VendorCreditsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ supplierId: "", date: "", reason: "", lines: [{ description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] });

  const { data: suppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Array<{ id: string; name: string; code: string }>; },
  });

  const { data: credits = [], isLoading } = useQuery({
    queryKey: ["vendor-credits"],
    queryFn: async () => { const { data } = await api.get("/vendor-credits"); return data.data as VendorCredit[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/vendor-credits", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["vendor-credits"] }); setShowForm(false); toast.success("Vendor credit created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/vendor-credits/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["vendor-credits"] }); setDeletingId(null); toast.success("Vendor credit deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addLine = () => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantity: "1", unitPrice: "0", taxRate: "10" }] }));
  const removeLine = (i: number) => setForm((p) => ({ ...p, lines: p.lines.filter((_, idx) => idx !== i) }));

  const columns: ColumnDef<VendorCredit>[] = [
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
      <PageHeaderV2 title="Vendor Credits" subtitle="Manage credits from suppliers"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Vendor Credit</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={credits} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No vendor credits" emptyDescription="Create a vendor credit to adjust supplier bills." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Vendor Credit" size="lg"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.supplierId || !form.date}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Supplier</label><select value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))} className="input"><option value="">Select...</option>{(suppliers || []).map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}</select></div>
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
