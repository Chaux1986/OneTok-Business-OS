import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface GoodsReceivedNote {
  id: string; number: string; supplierId: string; purchaseOrderId: string;
  receivedDate: string; status: string; deliveryNoteNumber: string;
}

interface Supplier { id: string; code: string; name: string; }

export function GoodsReceivedNotesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    supplierId: "", purchaseOrderId: "", receivedDate: new Date().toISOString().split("T")[0],
    deliveryNoteNumber: "", receivedBy: "", notes: "",
    lines: [{ description: "", quantityReceived: "1", quantityAccepted: "1", quantityRejected: "0" }] as { description: string; quantityReceived: string; quantityAccepted: string; quantityRejected: string; rejectionReason?: string }[],
  });

  const { data: grns = [], isLoading } = useQuery({
    queryKey: ["goods-received-notes"],
    queryFn: async () => { const { data } = await api.get("/goods-received-notes"); return data.data as GoodsReceivedNote[]; },
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/goods-received-notes", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["goods-received-notes"] }); setShowForm(false); toast.success("Goods received note created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/goods-received-notes/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["goods-received-notes"] }); setDeletingId(null); toast.success("GRN deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getSupplierName(id: string) { return suppliers.find((s) => s.id === id)?.name || "—"; }

  const columns: ColumnDef<GoodsReceivedNote>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "supplierId", header: "Supplier", cell: ({ row }) => <span className="text-sm">{getSupplierName(row.original.supplierId)}</span> },
    { accessorKey: "receivedDate", header: "Received", cell: ({ row }) => <span className="text-sm">{row.original.receivedDate}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Goods Received Notes" subtitle="Track goods received against purchase orders."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New GRN</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="goods-received-notes"
        title="All receipts"
        subtitle="Search, sort, and export receipts"
        columns={columns} data={grns} isLoading={isLoading} searchable={true} pageSize={10}
        onRowClick={(row) => navigate(`/goods-received-notes/${row.id}`)}
        emptyTitle="No goods received notes" emptyDescription="Record incoming goods from suppliers."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create GRN</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title="Create Goods Received Note" size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); }}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.supplierId || createMutation.isPending}>Create</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Supplier</label>
            <select value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))} className="select">
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Received Date</label>
            <input type="date" value={form.receivedDate} onChange={(e) => setForm((p) => ({ ...p, receivedDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Delivery Note #</label>
            <input type="text" value={form.deliveryNoteNumber} onChange={(e) => setForm((p) => ({ ...p, deliveryNoteNumber: e.target.value }))} className="input" />
          </div>
        </div>
        <div className="space-y-2">
          {form.lines.map((line, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input placeholder="Description" value={line.description} onChange={(e) => { const lines = [...form.lines]; lines[i].description = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input flex-1" />
              <input placeholder="Received" value={line.quantityReceived} onChange={(e) => { const lines = [...form.lines]; lines[i].quantityReceived = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-16 text-right" />
              <input placeholder="Accepted" value={line.quantityAccepted} onChange={(e) => { const lines = [...form.lines]; lines[i].quantityAccepted = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-16 text-right" />
              <input placeholder="Rejected" value={line.quantityRejected} onChange={(e) => { const lines = [...form.lines]; lines[i].quantityRejected = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-16 text-right" />
            </div>
          ))}
          <button onClick={() => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantityReceived: "1", quantityAccepted: "1", quantityRejected: "0" }] }))} className="text-sm text-brand-600 hover:text-brand-700 font-medium">+ Add Line</button>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
