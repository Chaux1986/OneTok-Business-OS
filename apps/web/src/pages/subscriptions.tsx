import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Subscription { id: string; planId: string; status: string; startDate: string | null; renewDate: string | null; cancelDate: string | null; }

const emptyForm = { planId: "", status: "active", startDate: "", renewDate: "", cancelDate: "" };

export function SubscriptionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => { const { data } = await api.get("/subscriptions"); return data.data as Subscription[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/subscriptions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscriptions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Subscription created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/subscriptions/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscriptions"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Subscription updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/subscriptions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscriptions"] }); setDeletingId(null); toast.success("Subscription deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Subscription) {
    setForm({ planId: row.planId ?? "", status: row.status, startDate: row.startDate ?? "", renewDate: row.renewDate ?? "", cancelDate: row.cancelDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Subscription>[] = [
    { accessorKey: "planId", header: "Plan", cell: ({ row }) => <span className="text-sm font-medium">{row.original.planId || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "startDate", header: "Start Date", cell: ({ row }) => <span className="text-sm">{row.original.startDate || "—"}</span> },
    { accessorKey: "renewDate", header: "Renew Date", cell: ({ row }) => <span className="text-sm">{row.original.renewDate || "—"}</span> },
    { accessorKey: "cancelDate", header: "Cancel Date", cell: ({ row }) => <span className="text-sm">{row.original.cancelDate || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Subscriptions" subtitle={`${subscriptions.length} subscriptions`}
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Subscription</button>}
      />
      <AdvancedDataTable columns={columns} data={subscriptions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No subscriptions" emptyDescription="Track customer subscriptions to your plans."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Subscription</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Subscription" : "Create Subscription"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.planId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Plan ID</label><input value={form.planId} onChange={(e) => setForm((p) => ({ ...p, planId: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="active">Active</option><option value="past_due">Past Due</option><option value="cancelled">Cancelled</option></select></div>
          <div><label className="label">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Renew Date</label><input type="date" value={form.renewDate} onChange={(e) => setForm((p) => ({ ...p, renewDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Cancel Date</label><input type="date" value={form.cancelDate} onChange={(e) => setForm((p) => ({ ...p, cancelDate: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this subscription?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
