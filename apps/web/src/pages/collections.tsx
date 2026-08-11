import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Collection { id: string; customerId: string; invoiceId: string | null; contactMethod: string | null; status: string; notes: string | null; followUpDate: string | null; }

export function CollectionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ customerId: "", invoiceId: "", contactMethod: "phone", notes: "", followUpDate: "" });

  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Array<{ id: string; name: string; code: string }>; },
  });

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ["collections"],
    queryFn: async () => { const { data } = await api.get("/collections"); return data.data as Collection[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/collections", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["collections"] }); setShowForm(false); setForm({ customerId: "", invoiceId: "", contactMethod: "phone", notes: "", followUpDate: "" }); toast.success("Collection created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/collections/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["collections"] }); setDeletingId(null); toast.success("Collection deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/collections/${id}/complete`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["collections"] }); toast.success("Collection completed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Collection>[] = [
    { accessorKey: "customerId", header: "Customer", cell: ({ row }) => <span className="text-sm">{row.original.customerId}</span> },
    { accessorKey: "contactMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize">{row.original.contactMethod || "—"}</span> },
    { accessorKey: "followUpDate", header: "Follow Up", cell: ({ row }) => <span className="text-sm font-mono">{row.original.followUpDate || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "notes", header: "Notes", cell: ({ row }) => <span className="text-sm max-w-xs truncate">{row.original.notes || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2">
        {row.original.status !== "completed" && <button className="text-xs text-success-600 hover:underline" onClick={() => completeMutation.mutate(row.original.id)}>Complete</button>}
        <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Collections" subtitle="Track collection activities for overdue invoices"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>New Collection</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={collections} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No collections" emptyDescription="Create a collection activity to follow up on overdue invoices." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="New Collection Activity"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.customerId}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Customer</label><select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="input"><option value="">Select...</option>{(customers || []).map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select></div>
          <div><label className="label">Contact Method</label><select value={form.contactMethod} onChange={(e) => setForm((p) => ({ ...p, contactMethod: e.target.value }))} className="input"><option value="phone">Phone</option><option value="email">Email</option><option value="sms">SMS</option><option value="letter">Letter</option><option value="visit">Visit</option></select></div>
          <div><label className="label">Follow Up Date</label><input type="date" value={form.followUpDate} onChange={(e) => setForm((p) => ({ ...p, followUpDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={3} /></div>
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
