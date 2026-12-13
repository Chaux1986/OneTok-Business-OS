import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface UsageRecord { id: string; subscriptionId: string; metric: string; quantity: number; period: string; recordedAt: string; }

const emptyForm = { subscriptionId: "", metric: "", quantity: "", period: "", recordedAt: "" };

export function UsageRecordsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["usage-records"],
    queryFn: async () => { const { data } = await api.get("/usage-records"); return data.data as UsageRecord[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/usage-records", { ...d, quantity: d.quantity || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["usage-records"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Usage record created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/usage-records/${editingId}`, { ...d, quantity: d.quantity || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["usage-records"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Usage record updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/usage-records/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["usage-records"] }); setDeletingId(null); toast.success("Usage record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: UsageRecord) {
    setForm({ subscriptionId: row.subscriptionId ?? "", metric: row.metric, quantity: String(row.quantity ?? ""), period: row.period ?? "", recordedAt: row.recordedAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<UsageRecord>[] = [
    { accessorKey: "subscriptionId", header: "Subscription", cell: ({ row }) => <span className="text-sm font-medium">{row.original.subscriptionId || "—"}</span> },
    { accessorKey: "metric", header: "Metric", cell: ({ row }) => <span className="text-sm">{row.original.metric}</span> },
    { accessorKey: "quantity", header: "Quantity", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.quantity).toLocaleString()}</span> },
    { accessorKey: "period", header: "Period", cell: ({ row }) => <span className="text-sm">{row.original.period || "—"}</span> },
    { accessorKey: "recordedAt", header: "Recorded At", cell: ({ row }) => <span className="text-sm">{row.original.recordedAt ? new Date(row.original.recordedAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Usage Records" subtitle="Track subscription usage recorded against billing."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Record</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="usage-records"
        title="All usage records"
        subtitle="Search, sort, and export usage records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No usage records" emptyDescription="Track metered usage against subscriptions."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Record</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Usage Record" : "Create Usage Record"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.subscriptionId || !form.metric}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Subscription ID</label><input value={form.subscriptionId} onChange={(e) => setForm((p) => ({ ...p, subscriptionId: e.target.value }))} className="input" /></div>
          <div><label className="label">Metric</label><input value={form.metric} onChange={(e) => setForm((p) => ({ ...p, metric: e.target.value }))} className="input" /></div>
          <div><label className="label">Quantity</label><input type="number" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} className="input" /></div>
          <div><label className="label">Period</label><input value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} className="input" placeholder="e.g. 2026-07" /></div>
          <div><label className="label">Recorded At</label><input type="datetime-local" value={form.recordedAt} onChange={(e) => setForm((p) => ({ ...p, recordedAt: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this usage record?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
