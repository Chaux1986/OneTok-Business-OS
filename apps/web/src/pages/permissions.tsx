import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Permission {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export function PermissionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: permissions = [], isLoading } = useQuery({
    queryKey: ["permissions"],
    queryFn: async () => { const { data } = await api.get("/permissions"); return data.data as Permission[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => api.post("/permissions", { name: data.name, description: data.description || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["permissions"] }); setShowForm(false); setForm({ name: "", description: "" }); toast.success("Permission created"); },
    onError: () => toast.error("Failed to create permission"),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: typeof form) => api.put(`/permissions/${editingId}`, { name: data.name, description: data.description || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["permissions"] }); setShowForm(false); setEditingId(null); setForm({ name: "", description: "" }); toast.success("Permission updated"); },
    onError: () => toast.error("Failed to update permission"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/permissions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["permissions"] }); toast.success("Permission deleted"); },
    onError: () => toast.error("Failed to delete permission"),
  });

  const columns: ColumnDef<Permission>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span>,
    },
    {
      id: "description",
      header: "Description",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.description || "—"}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs" style={{ color: "var(--color-danger)" }}>Delete</button>
        </div>
      ),
    },
  ];

  function handleEdit(row: Permission) {
    setForm({ name: row.name, description: row.description ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Permissions"
        subtitle="Manage system permissions"
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Permission</button>}
      />

      <AdvancedDataTable
        columns={columns}
        data={permissions}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No permissions yet"
        emptyDescription="Create your first permission to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Permission</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Permission" : "Create Permission"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={createMutation.isPending || updateMutation.isPending || !form.name}>
              {editingId ? "Update" : createMutation.isPending ? "Creating..." : "Create Permission"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. branches.create" />
          </div>
          <div>
            <label className="label">Description</label>
            <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" />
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
