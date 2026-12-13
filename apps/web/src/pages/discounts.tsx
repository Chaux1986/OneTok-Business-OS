import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Discount {
  id: string; name: string; description: string; discountType: string;
  value: string; appliesTo: string; customerGroupId: string; productId: string;
  minQuantity: string; maxDiscount: string; isActive: boolean;
  startDate: string; endDate: string; priority: string;
}

export function DiscountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", discountType: "percentage", value: "0",
    appliesTo: "all", customerGroupId: "", productId: "", minQuantity: "",
    maxDiscount: "", isActive: true, startDate: "", endDate: "", priority: "0",
  });

  const { data: discounts = [], isLoading } = useQuery({
    queryKey: ["discounts"],
    queryFn: async () => { const { data } = await api.get("/discounts"); return data.data as Discount[]; },
  });

  const { data: customerGroups = [] } = useQuery({
    queryKey: ["customer-groups"],
    queryFn: async () => { const { data } = await api.get("/customer-groups"); return data.data as { id: string; name: string }[]; },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => { const { data } = await api.get("/products"); return data.data as { id: string; name: string }[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/discounts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["discounts"] }); setShowForm(false); toast.success("Discount created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/discounts/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["discounts"] }); setShowForm(false); setEditingId(null); toast.success("Discount updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/discounts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["discounts"] }); setDeletingId(null); toast.success("Discount deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Discount) {
    setForm({
      name: row.name, description: row.description || "", discountType: row.discountType,
      value: row.value, appliesTo: row.appliesTo, customerGroupId: row.customerGroupId || "",
      productId: row.productId || "", minQuantity: row.minQuantity || "",
      maxDiscount: row.maxDiscount || "", isActive: row.isActive,
      startDate: row.startDate || "", endDate: row.endDate || "", priority: row.priority,
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Discount>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "discountType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.discountType}</span> },
    { accessorKey: "value", header: "Value", cell: ({ row }) => <span className="text-sm font-mono">{row.original.discountType === "percentage" ? `${row.original.value}%` : Number(row.original.value).toLocaleString()}</span> },
    { accessorKey: "appliesTo", header: "Applies To", cell: ({ row }) => <span className="text-sm capitalize">{row.original.appliesTo}</span> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <span className="text-sm">{row.original.priority}</span> },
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
      <PageHeaderV2 title="Discount Rules" subtitle="Manage discount rules applied to sales."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Discount Rule</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="discounts"
        title="All rules"
        subtitle="Search, sort, and export rules"
        columns={columns} data={discounts} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No discount rules" emptyDescription="Create your first discount rule to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Discount Rule</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Discount Rule" : "Create Discount Rule"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)}
              disabled={!form.name || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Rule Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Early Payment Discount" />
          </div>
          <div>
            <label className="label">Discount Type</label>
            <select value={form.discountType} onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))} className="select">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div>
            <label className="label">Value</label>
            <input type="number" value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Applies To</label>
            <select value={form.appliesTo} onChange={(e) => setForm((p) => ({ ...p, appliesTo: e.target.value }))} className="select">
              <option value="all">All Items</option>
              <option value="customer_group">Customer Group</option>
              <option value="product">Specific Product</option>
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <input type="number" value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="input" placeholder="0" />
          </div>
          {form.appliesTo === "customer_group" && (
            <div>
              <label className="label">Customer Group</label>
              <select value={form.customerGroupId} onChange={(e) => setForm((p) => ({ ...p, customerGroupId: e.target.value }))} className="select">
                <option value="">Select group</option>
                {customerGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
          )}
          {form.appliesTo === "product" && (
            <div>
              <label className="label">Product</label>
              <select value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="select">
                <option value="">Select product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label">Min Quantity</label>
            <input type="number" value={form.minQuantity} onChange={(e) => setForm((p) => ({ ...p, minQuantity: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Max Discount</label>
            <input type="number" value={form.maxDiscount} onChange={(e) => setForm((p) => ({ ...p, maxDiscount: e.target.value }))} className="input" />
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" />
            <label htmlFor="isActive" className="text-sm">Active</label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this discount rule?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
