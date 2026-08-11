import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Branch {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  isHeadOffice: boolean;
  isActive: boolean;
}

export function BranchesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", address: "", phone: "", email: "", isHeadOffice: false });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: branches = [], isLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => { const { data } = await api.get("/branches"); return data.data as Branch[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      return api.post("/branches", {
        name: data.name,
        code: data.code,
        address: data.address || undefined,
        phone: data.phone || undefined,
        email: data.email || undefined,
        isHeadOffice: data.isHeadOffice,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      setShowForm(false);
      setForm({ name: "", code: "", address: "", phone: "", email: "", isHeadOffice: false });
      toast.success("Branch created");
    },
    onError: () => toast.error("Failed to create branch"),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/branches/${editingId}`, { ...d, address: d.address || undefined, phone: d.phone || undefined, email: d.email || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["branches"] }); setShowForm(false); setEditingId(null); setForm({ name: "", code: "", address: "", phone: "", email: "", isHeadOffice: false }); toast.success("Branch updated"); },
    onError: () => toast.error("Failed to update branch"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/branches/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["branches"] }); toast.success("Branch deleted"); },
    onError: () => toast.error("Failed to delete branch"),
  });

  const columns: ColumnDef<Branch>[] = [
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="text-sm" style={{ color: "var(--color-text)" }}>
          {row.original.name}
          {row.original.isHeadOffice && <span className="ml-2 badge-brand">HQ</span>}
        </span>
      ),
    },
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.code}</span>,
    },
    {
      id: "phone",
      header: "Phone",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.phone || "—"}</span>,
    },
    {
      id: "isActive",
      header: "Status",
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

  function handleEdit(row: Branch) {
    setForm({ name: row.name, code: row.code, address: row.address ?? "", phone: row.phone ?? "", email: row.email ?? "", isHeadOffice: row.isHeadOffice });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Branches"
        subtitle="Manage your company branches"
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Branch</button>}
      />

      <AdvancedDataTable
        columns={columns}
        data={branches}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No branches yet"
        emptyDescription="Add your first branch to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Branch</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Branch" : "Create Branch"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={createMutation.isPending || updateMutation.isPending || !form.name || !form.code}>
              {editingId ? "Update" : createMutation.isPending ? "Creating..." : "Create Branch"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Address</label>
            <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" />
          </div>
          <div className="flex items-center gap-2 pt-6">
            <input type="checkbox" checked={form.isHeadOffice} onChange={(e) => setForm((p) => ({ ...p, isHeadOffice: e.target.checked }))} className="rounded" />
            <label className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Head Office</label>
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
