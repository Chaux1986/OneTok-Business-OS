import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Role {
  id: string;
  name: string;
  description: string | null;
  companyId: string;
  createdAt: string;
  permissions?: Permission[];
}

interface Permission {
  id: string;
  name: string;
  description: string | null;
}

export function RolesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => { const { data } = await api.get("/roles"); return data.data as Role[]; },
  });

  const { data: allPermissions } = useQuery({
    queryKey: ["permissions"],
    queryFn: async () => { const { data } = await api.get("/permissions"); return data.data as Permission[]; },
  });

  const { data: rolePermissions } = useQuery({
    queryKey: ["rolePermissions", expandedRole],
    queryFn: async () => {
      if (!expandedRole) return null;
      const { data } = await api.get(`/roles/${expandedRole}`);
      return data.data as Role;
    },
    enabled: !!expandedRole,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => api.post("/roles", { name: data.name, description: data.description || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["roles"] }); setShowForm(false); setEditingId(null); setForm({ name: "", description: "" }); toast.success("Role created"); },
    onError: () => toast.error("Failed to create role"),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: typeof form) => api.put(`/roles/${editingId}`, { name: data.name, description: data.description || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["roles"] }); setShowForm(false); setEditingId(null); setForm({ name: "", description: "" }); toast.success("Role updated"); },
    onError: () => toast.error("Failed to update role"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/roles/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["roles"] }); setDeletingId(null); toast.success("Role deleted"); },
    onError: () => toast.error("Failed to delete role"),
  });

  const assignPermMutation = useMutation({
    mutationFn: async ({ roleId, permissionId }: { roleId: string; permissionId: string }) => api.post(`/roles/${roleId}/permissions`, { permissionId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rolePermissions"] }); toast.success("Permission assigned"); },
    onError: () => toast.error("Failed to assign permission"),
  });

  const removePermMutation = useMutation({
    mutationFn: async ({ roleId, permissionId }: { roleId: string; permissionId: string }) => api.delete(`/roles/${roleId}/permissions/${permissionId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rolePermissions"] }); toast.success("Permission removed"); },
    onError: () => toast.error("Failed to remove permission"),
  });

  const assignedPermIds = new Set(rolePermissions?.permissions?.map((p) => p.id) ?? []);
  const availablePermissions = allPermissions?.filter((p) => !assignedPermIds.has(p.id)) ?? [];

  function handleEdit(role: Role) {
    setForm({ name: role.name, description: role.description ?? "" });
    setEditingId(role.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Roles"
        subtitle="Manage roles and their permissions"
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Role</button>}
      />

      {isLoading ? (
        <p style={{ color: "var(--color-text-muted)" }} className="text-sm">Loading...</p>
      ) : roles.length === 0 ? (
        <EmptyState
          title="No roles yet"
          description="Create your first role to get started."
          action={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Role</button>}
        />
      ) : (
        <div className="space-y-3">
          {roles.map((role) => (
            <div key={role.id} className="card overflow-hidden">
              <div
                className="flex items-center justify-between px-6 py-4 cursor-pointer transition-colors"
                style={{ backgroundColor: hoveredId === role.id ? "var(--color-surface-hover)" : undefined }}
                onMouseEnter={() => setHoveredId(role.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setExpandedRole(expandedRole === role.id ? null : role.id)}
              >
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{role.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>{role.description || "No description"}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{expandedRole === role.id ? "▲" : "▼"}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleEdit(role); }} className="text-sm btn-ghost">
                    Edit
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setDeletingId(role.id); }} className="text-sm" style={{ color: "var(--color-danger)" }}>
                    Delete
                  </button>
                </div>
              </div>

              {expandedRole === role.id && (
                <div className="border-t px-6 py-4" style={{ borderTopColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
                  <p className="text-xs font-medium uppercase mb-3" style={{ color: "var(--color-text-muted)" }}>Permissions</p>

                  {rolePermissions?.permissions && rolePermissions.permissions.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {rolePermissions.permissions.map((perm) => (
                        <span key={perm.id} className="inline-flex items-center gap-1 badge-brand text-xs px-2.5 py-1 rounded-full">
                          {perm.name}
                          <button onClick={() => removePermMutation.mutate({ roleId: role.id, permissionId: perm.id })} className="text-brand-500 hover:text-brand-700 ml-1">
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm mb-4" style={{ color: "var(--color-text-muted)" }}>No permissions assigned.</p>
                  )}

                  {availablePermissions.length > 0 && (
                    <div>
                      <p className="text-xs mb-2" style={{ color: "var(--color-text-muted)" }}>Add permission:</p>
                      <div className="flex flex-wrap gap-2">
                        {availablePermissions.map((perm) => (
                          <button
                            key={perm.id}
                            onClick={() => assignPermMutation.mutate({ roleId: role.id, permissionId: perm.id })}
                            className="text-xs px-2.5 py-1 rounded-full border border-brand-300 text-brand-600 hover:bg-brand-50 transition-colors"
                          >
                            + {perm.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Role" : "Create Role"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={createMutation.isPending || updateMutation.isPending || !form.name}>
              {editingId ? "Update" : createMutation.isPending ? "Creating..." : "Create Role"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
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
        message="Are you sure you want to delete this role? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
