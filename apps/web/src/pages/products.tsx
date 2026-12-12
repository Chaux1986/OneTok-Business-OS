import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Product {
  id: string; sku: string; name: string; type: string;
  unit: string; costPrice: string; sellPrice: string; taxRate: string;
  minStock: number; isActive: boolean;
}

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ sku: "", name: "", description: "", type: "inventory", unit: "each", costPrice: "0", sellPrice: "0", taxRate: "10", minStock: 0 });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => { const { data } = await api.get("/products"); return data.data as Product[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/products", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); setShowForm(false); setForm({ sku: "", name: "", description: "", type: "inventory", unit: "each", costPrice: "0", sellPrice: "0", taxRate: "10", minStock: 0 }); toast.success("Product created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/products/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ sku: "", name: "", description: "", type: "inventory", unit: "each", costPrice: "0", sellPrice: "0", taxRate: "10", minStock: 0 });
      toast.success("Product updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); setDeletingId(null); toast.success("Product deleted"); },
    onError: () => toast.error("Failed to delete product"),
  });

  function handleEdit(row: Product) {
    setForm({ sku: row.sku, name: row.name, description: "", type: row.type, unit: row.unit, costPrice: row.costPrice, sellPrice: row.sellPrice, taxRate: row.taxRate, minStock: row.minStock });
    setEditingId(row.id);
    setShowForm(true);
  }

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  const columns: ColumnDef<Product>[] = [
    { accessorKey: "sku", header: "SKU", cell: (info) => <span className="text-sm font-mono font-medium text-brand-600">{info.getValue<string>()}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <Link to={`/products/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link> },
    { accessorKey: "type", header: "Type", cell: (info) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{(info.getValue<string>()).replace("_", " ")}</span> },
    {
      accessorKey: "costPrice",
      header: "Cost",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "sellPrice",
      header: "Sell",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: (info) => <StatusBadge status={info.getValue<boolean>() ? "active" : "inactive"} />,
    },
    {
      id: "actions",
      header: "",
      cell: (info) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(info.row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(info.row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  const activeCount = products.filter((p) => p.isActive).length;
  const inventoryCount = products.filter((p) => p.type === "inventory").length;
  const avgSell = products.length ? products.reduce((s, p) => s + Number(p.sellPrice || 0), 0) / products.length : 0;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Products"
        subtitle="Manage your catalog, pricing, and stock-ready items."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Product</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total products", value: String(products.length), note: "Catalog items", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "Available for use", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Inventory items", value: String(inventoryCount), note: "Stock-tracked products", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Avg. sell price", value: fmt(String(avgSell)), note: "Across all products", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable
        columns={columns}
        data={products}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="products"
        title="All products"
        subtitle="Search and manage your product catalog"
        emptyTitle="No products yet"
        emptyDescription="Add your first product to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Product</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Product" : "Create Product"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.sku || !form.name}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">SKU</label>
            <input value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="inventory">Inventory</option>
              <option value="service">Service</option>
              <option value="non_inventory">Non-Inventory</option>
            </select>
          </div>
          <div>
            <label className="label">Unit</label>
            <input value={form.unit} onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Cost Price (PGK)</label>
            <input type="number" value={form.costPrice} onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Sell Price (PGK)</label>
            <input type="number" value={form.sellPrice} onChange={(e) => setForm((p) => ({ ...p, sellPrice: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Tax Rate (%)</label>
            <input type="number" value={form.taxRate} onChange={(e) => setForm((p) => ({ ...p, taxRate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Min Stock</label>
            <input type="number" value={form.minStock} onChange={(e) => setForm((p) => ({ ...p, minStock: Number(e.target.value) }))} className="input" />
          </div>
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
