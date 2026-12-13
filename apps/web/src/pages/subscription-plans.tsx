import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SubscriptionPlan { id: string; name: string; code: string; description: string | null; price: number; billingCycle: string; features: string | null; isActive: boolean; }

const emptyForm = { name: "", code: "", description: "", price: "", billingCycle: "monthly", features: "", isActive: true };

export function SubscriptionPlansPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: async () => { const { data } = await api.get("/subscription-plans"); return data.data as SubscriptionPlan[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/subscription-plans", { ...d, price: d.price || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscription-plans"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Plan created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/subscription-plans/${editingId}`, { ...d, price: d.price || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscription-plans"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Plan updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/subscription-plans/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["subscription-plans"] }); setDeletingId(null); toast.success("Plan deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SubscriptionPlan) {
    setForm({ name: row.name, code: row.code, description: row.description ?? "", price: String(row.price ?? ""), billingCycle: row.billingCycle, features: row.features ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SubscriptionPlan>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "code", header: "Code", cell: ({ row }) => <span className="text-sm font-mono">{row.original.code}</span> },
    { accessorKey: "price", header: "Price", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.price).toLocaleString()}</span> },
    { accessorKey: "billingCycle", header: "Billing Cycle", cell: ({ row }) => <span className="text-sm capitalize">{row.original.billingCycle}</span> },
    { accessorKey: "features", header: "Features", cell: ({ row }) => <span className="text-sm">{row.original.features || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Subscription Plans" subtitle="Manage subscription plans and pricing."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Plan</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="subscription-plans"
        title="All plans"
        subtitle="Search, sort, and export plans"
        columns={columns} data={plans} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No plans" emptyDescription="Define plans your customers subscribe to."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Plan</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Plan" : "Create Plan"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.code}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Code</label><input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" /></div>
          <div><label className="label">Price</label><input type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="input" /></div>
          <div><label className="label">Billing Cycle</label><select value={form.billingCycle} onChange={(e) => setForm((p) => ({ ...p, billingCycle: e.target.value }))} className="select"><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="annual">Annual</option></select></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Features</label><textarea value={form.features} onChange={(e) => setForm((p) => ({ ...p, features: e.target.value }))} className="input" rows={2} placeholder="Comma-separated feature list" /></div>
          <div className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" /><label htmlFor="isActive" className="text-sm">Active</label></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this subscription plan?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
