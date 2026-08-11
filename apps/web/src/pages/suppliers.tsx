import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Supplier { id: string; code: string; name: string; email: string | null; phone: string | null; isActive: boolean; }

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", email: "", phone: "", address: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: suppliers = [], isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/suppliers", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setShowForm(false);
      setForm({ code: "", name: "", email: "", phone: "", address: "" });
      toast.success("Supplier created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/suppliers/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ code: "", name: "", email: "", phone: "", address: "" });
      toast.success("Supplier updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/suppliers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["suppliers"] }); setDeletingId(null); toast.success("Supplier deleted"); },
    onError: () => toast.error("Failed to delete supplier"),
  });

  function handleEdit(row: Supplier) {
    setForm({ code: row.code, name: row.name, email: row.email ?? "", phone: row.phone ?? "", address: "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Supplier>[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.code}</span>,
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <Link to={`/suppliers/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link>,
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.email || "—"}</span>,
    },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Suppliers"
        subtitle={`${suppliers.length} suppliers`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Supplier</button>}
      />

      <AdvancedDataTable
        columns={columns}
        data={suppliers}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No suppliers yet"
        emptyDescription="Add your first supplier to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Supplier</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Supplier" : "Create Supplier"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.code || !form.name}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Address</label>
            <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} className="input" />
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
