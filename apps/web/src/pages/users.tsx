import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  companyId: string;
  branchId: string | null;
  createdAt: string;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
}

export function UsersPage() {
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", branchId: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const { data } = await api.get("/users"); return data.data as User[]; },
  });

  const { data: allRoles } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => { const { data } = await api.get("/roles"); return data.data as Role[]; },
  });

  const { data: userRoles } = useQuery({
    queryKey: ["userRoles", selectedUser],
    queryFn: async () => {
      if (!selectedUser) return [];
      const { data } = await api.get(`/users/${selectedUser}/roles`);
      return data.data as Role[];
    },
    enabled: !!selectedUser,
  });

  const assignRoleMutation = useMutation({
    mutationFn: async ({ userId, roleId }: { userId: string; roleId: string }) => api.post(`/users/${userId}/roles`, { roleId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["userRoles"] }); toast.success("Role assigned"); },
    onError: () => toast.error("Failed to assign role"),
  });

  const removeRoleMutation = useMutation({
    mutationFn: async ({ userId, roleId }: { userId: string; roleId: string }) => api.delete(`/users/${userId}/roles/${roleId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["userRoles"] }); toast.success("Role removed"); },
    onError: () => toast.error("Failed to remove role"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => api.put(`/users/${userId}`, { isActive }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["users"] }); toast.success("User status updated"); },
    onError: () => toast.error("Failed to update user status"),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/users/${editingId}`, { firstName: d.firstName || undefined, lastName: d.lastName || undefined, email: d.email, branchId: d.branchId || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["users"] }); setShowForm(false); setEditingId(null); setForm({ firstName: "", lastName: "", email: "", branchId: "" }); toast.success("User updated"); },
    onError: () => toast.error("Failed to update user"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["users"] }); toast.success("User deleted"); },
    onError: () => toast.error("Failed to delete user"),
  });

  const assignedRoleIds = new Set(userRoles?.map((r) => r.id) ?? []);
  const availableRoles = allRoles?.filter((r) => !assignedRoleIds.has(r.id)) ?? [];

  function handleEdit(row: User) {
    setForm({ firstName: row.firstName ?? "", lastName: row.lastName ?? "", email: row.email, branchId: row.branchId ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<User>[] = [
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => <span style={{ color: "var(--color-text)" }} className="text-sm font-medium">{`${row.original.firstName || ""} ${row.original.lastName || ""}`.trim() || "—"}</span>,
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span style={{ color: "var(--color-text-secondary)" }} className="text-sm">{row.original.email}</span>,
    },
    {
      id: "isActive",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
          <button
            onClick={(e) => { e.stopPropagation(); toggleActiveMutation.mutate({ userId: row.original.id, isActive: !row.original.isActive }); }}
            className="btn-ghost text-xs"
          >
            {row.original.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Users" subtitle="Manage company users and their role assignments" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AdvancedDataTable
            columns={columns}
            data={users}
            isLoading={isLoading}
            searchable={true}
            pageSize={10}
            emptyTitle="No users found"
            emptyDescription="No users have been added yet."
            onRowClick={(row) => setSelectedUser(row.id)}
          />
        </div>

        <div>
          <div className="card p-6">
            <h3 className="text-sm font-medium mb-4" style={{ color: "var(--color-text)" }}>
              {selectedUser ? "Assigned Roles" : "Select a user to manage roles"}
            </h3>

            {selectedUser && (
              <>
                {userRoles && userRoles.length > 0 ? (
                  <div className="space-y-2">
                    {userRoles.map((role) => (
                      <div key={role.id} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ backgroundColor: "var(--color-surface)" }}>
                        <span className="text-sm" style={{ color: "var(--color-text)" }}>{role.name}</span>
                        <button onClick={() => removeRoleMutation.mutate({ userId: selectedUser, roleId: role.id })} className="text-xs text-danger-600 hover:text-danger-700">
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm mb-4" style={{ color: "var(--color-text-secondary)" }}>No roles assigned.</p>
                )}

                {availableRoles.length > 0 && (
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
                    <p className="text-xs mb-2" style={{ color: "var(--color-text-secondary)" }}>Add role:</p>
                    <div className="space-y-1">
                      {availableRoles.map((role) => (
                        <button
                          key={role.id}
                          onClick={() => assignRoleMutation.mutate({ userId: selectedUser, roleId: role.id })}
                          className="w-full text-left text-sm px-3 py-2 rounded-lg hover:bg-brand-50 text-brand-700 transition-colors"
                        >
                          + {role.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title="Edit User"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending || !form.email}>
              {updateMutation.isPending ? "Updating..." : "Update"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">First Name</label>
            <input value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Last Name</label>
            <input value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this user? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
