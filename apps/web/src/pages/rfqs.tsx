import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Rfq {
  id: string; number: string; title: string; status: string;
  issueDate: string; closingDate: string; currency: string;
}

export function RfqsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", issueDate: new Date().toISOString().split("T")[0],
    closingDate: "", currency: "PGK", notes: "",
    lines: [{ description: "", quantity: "1" }] as { description: string; quantity: string }[],
  });

  const { data: rfqs = [], isLoading } = useQuery({
    queryKey: ["rfqs"],
    queryFn: async () => { const { data } = await api.get("/rfqs"); return data.data as Rfq[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/rfqs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rfqs"] }); setShowForm(false); toast.success("RFQ created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/rfqs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rfqs"] }); setDeletingId(null); toast.success("RFQ deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Rfq>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "issueDate", header: "Issue Date", cell: ({ row }) => <span className="text-sm">{row.original.issueDate}</span> },
    { accessorKey: "closingDate", header: "Closing", cell: ({ row }) => <span className="text-sm">{row.original.closingDate || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="RFQs" subtitle="Manage requests for quotation from suppliers."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New RFQ</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="rfqs"
        title="All requests for quotation"
        subtitle="Search, sort, and export requests for quotation"
        columns={columns} data={rfqs} isLoading={isLoading} searchable={true} pageSize={10}
        onRowClick={(row) => navigate(`/rfqs/${row.id}`)}
        emptyTitle="No RFQs" emptyDescription="Create your first request for quotation."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create RFQ</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title="Create RFQ" size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); }}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.title || createMutation.isPending}>Create</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="col-span-2">
            <label className="label">Title</label>
            <input type="text" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" placeholder="Office Supplies Q1 2026" />
          </div>
          <div>
            <label className="label">Issue Date</label>
            <input type="date" value={form.issueDate} onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Closing Date</label>
            <input type="date" value={form.closingDate} onChange={(e) => setForm((p) => ({ ...p, closingDate: e.target.value }))} className="input" />
          </div>
        </div>
        <div className="space-y-2">
          {form.lines.map((line, i) => (
            <div key={i} className="flex gap-2">
              <input placeholder="Description" value={line.description} onChange={(e) => { const lines = [...form.lines]; lines[i].description = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input flex-1" />
              <input placeholder="Qty" value={line.quantity} onChange={(e) => { const lines = [...form.lines]; lines[i].quantity = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-20 text-right" />
            </div>
          ))}
          <button onClick={() => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantity: "1" }] }))} className="text-sm text-brand-600 hover:text-brand-700 font-medium">+ Add Line</button>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
