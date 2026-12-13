import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface ProductCategory {
  id: string; name: string; description: string | null;
}

export function ProductCategoriesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => { const { data } = await api.get("/product-categories"); return data.data as ProductCategory[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/product-categories", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-categories"] }); setShowForm(false); setForm({ name: "", description: "" }); toast.success("Category created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, d }: { id: string; d: typeof form }) => api.put(`/product-categories/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-categories"] }); setShowForm(false); setEditingId(null); setForm({ name: "", description: "" }); toast.success("Category updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/product-categories/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-categories"] }); setDeletingId(null); toast.success("Category deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ProductCategory) {
    setForm({ name: row.name, description: row.description ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  function handleSave() {
    if (editingId) updateMutation.mutate({ id: editingId, d: form });
    else createMutation.mutate(form);
  }

  const columns: ColumnDef<ProductCategory>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.description || "—"}</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <button className="btn-ghost text-xs" onClick={() => handleEdit(row.original)}>Edit</button>
          <button className="btn-ghost text-xs text-red-500" onClick={() => setDeletingId(row.original.id)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Product Categories" subtitle="Organise products into sales categories."
        actions={<button className="btn-primary" onClick={() => { setEditingId(null); setForm({ name: "", description: "" }); setShowForm(true); }}>New Category</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="product-categories"
        title="All categories"
        subtitle="Search, sort, and export categories"
        columns={columns}
        data={categories}
        isLoading={isLoading}
        searchable={true}
        pageSize={15}
        emptyTitle="No categories yet"
        emptyDescription="Product categories will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => { setEditingId(null); setForm({ name: "", description: "" }); setShowForm(true); }}>New Category</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={editingId ? "Edit Category" : "New Category"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={!form.name || createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingId ? "Update" : "Create"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Category name" required />
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deleteMutation.mutate(deletingId!)}
        title="Delete Category"
        message="Are you sure you want to delete this category? Products in this category will have their category set to null."
        confirmLabel="Delete"
      />
    </div>
  );
}
