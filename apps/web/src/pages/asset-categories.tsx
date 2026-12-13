import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface AssetCategory { id: string; name: string; description: string; depreciationMethod: string; usefulLifeMonths: string; isActive: boolean; }

export function AssetCategoriesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AssetCategory>>({ name: "", description: "", depreciationMethod: "straight_line", usefulLifeMonths: "60", isActive: true });

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["asset-categories"],
    queryFn: async () => { const { data } = await api.get("/asset-categories"); return data.data as AssetCategory[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AssetCategory>) => api.post("/asset-categories", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-categories"] }); setShowForm(false); toast.success("Category created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<AssetCategory> & { id: string }) => api.put(`/asset-categories/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-categories"] }); setShowForm(false); toast.success("Category updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/asset-categories/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-categories"] }); setDeletingId(null); toast.success("Category deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AssetCategory>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "depreciationMethod", header: "Depreciation", cell: ({ row }) => <span className="text-sm capitalize">{row.original.depreciationMethod?.replace("_", " ") || "—"}</span> },
    { accessorKey: "usefulLifeMonths", header: "Life (months)", cell: ({ row }) => <span className="text-sm">{row.original.usefulLifeMonths || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <span className={`text-sm ${row.original.isActive ? "text-green-600" : "text-gray-400"}`}>{row.original.isActive ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Asset Categories" subtitle="Organise fixed assets into categories."
        actions={<button className="btn-primary" onClick={() => { setForm({ name: "", description: "", depreciationMethod: "straight_line", usefulLifeMonths: "60", isActive: true }); setShowForm(true); }}>New Category</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="asset-categories"
        title="All categories"
        subtitle="Search, sort, and export categories"
        columns={columns} data={categories} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No asset categories" emptyDescription="Create categories to organize fixed assets."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ name: "", description: "", depreciationMethod: "straight_line", usefulLifeMonths: "60", isActive: true }); setShowForm(true); }}>Create Category</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Category" : "New Asset Category"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.name || createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Category Name</label><input value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Depreciation Method</label><select value={form.depreciationMethod || "straight_line"} onChange={(e) => setForm((p) => ({ ...p, depreciationMethod: e.target.value }))} className="select"><option value="straight_line">Straight Line</option><option value="declining_balance">Declining Balance</option><option value="sum_of_years">Sum of Years</option><option value="units_of_production">Units of Production</option><option value="none">None</option></select></div>
          <div><label className="label">Useful Life (months)</label><input type="number" value={form.usefulLifeMonths || ""} onChange={(e) => setForm((p) => ({ ...p, usefulLifeMonths: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description || ""} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
