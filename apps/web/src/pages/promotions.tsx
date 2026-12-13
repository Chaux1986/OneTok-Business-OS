import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Promotion {
  id: string; code: string; name: string; description: string; type: string;
  value: string; minOrderAmount: string; maxDiscount: string; appliesTo: string;
  startDate: string; endDate: string; usageLimit: string; usageCount: string; isActive: boolean;
}

export function PromotionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: "", name: "", description: "", type: "percentage", value: "0",
    minOrderAmount: "", maxDiscount: "", appliesTo: "all",
    startDate: "", endDate: "", usageLimit: "", isActive: true,
  });

  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["promotions"],
    queryFn: async () => { const { data } = await api.get("/promotions"); return data.data as Promotion[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/promotions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["promotions"] }); setShowForm(false); toast.success("Promotion created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/promotions/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["promotions"] }); setShowForm(false); setEditingId(null); toast.success("Promotion updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/promotions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["promotions"] }); setDeletingId(null); toast.success("Promotion deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Promotion) {
    setForm({
      code: row.code, name: row.name, description: row.description || "", type: row.type,
      value: row.value, minOrderAmount: row.minOrderAmount || "", maxDiscount: row.maxDiscount || "",
      appliesTo: row.appliesTo, startDate: row.startDate, endDate: row.endDate,
      usageLimit: row.usageLimit || "", isActive: row.isActive,
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Promotion>[] = [
    { accessorKey: "code", header: "Code", cell: ({ row }) => <span className="text-sm font-mono font-medium">{row.original.code}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "value", header: "Value", cell: ({ row }) => <span className="text-sm font-mono">{row.original.type === "percentage" ? `${row.original.value}%` : Number(row.original.value).toLocaleString()}</span> },
    { accessorKey: "startDate", header: "Start", cell: ({ row }) => <span className="text-sm">{row.original.startDate}</span> },
    { accessorKey: "endDate", header: "End", cell: ({ row }) => <span className="text-sm">{row.original.endDate}</span> },
    { id: "active", header: "Active", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Promotions" subtitle="Manage promotional campaigns and offers."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Promotion</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="promotions"
        title="All promotions"
        subtitle="Search, sort, and export promotions"
        columns={columns} data={promotions} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No promotions" emptyDescription="Create your first promotion to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Promotion</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Promotion" : "Create Promotion"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)}
              disabled={!form.code || !form.name || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Code</label>
            <input type="text" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} className="input font-mono" placeholder="SUMMER25" />
          </div>
          <div>
            <label className="label">Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Summer Sale 25%" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div>
            <label className="label">Value</label>
            <input type="number" value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" />
          </div>
          {form.type === "fixed" && (
            <div>
              <label className="label">Min Order Amount</label>
              <input type="number" value={form.minOrderAmount} onChange={(e) => setForm((p) => ({ ...p, minOrderAmount: e.target.value }))} className="input" />
            </div>
          )}
          <div>
            <label className="label">Usage Limit</label>
            <input type="number" value={form.usageLimit} onChange={(e) => setForm((p) => ({ ...p, usageLimit: e.target.value }))} className="input" placeholder="Unlimited" />
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" />
            <label htmlFor="isActive" className="text-sm">Active</label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this promotion?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
