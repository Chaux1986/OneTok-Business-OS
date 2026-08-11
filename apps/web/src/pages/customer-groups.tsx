import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface CustomerGroup { id: string; name: string; description: string | null; color: string; }

export function CustomerGroupsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", color: "blue" });

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["customer-groups"],
    queryFn: async () => { const { data } = await api.get("/customer-groups"); return data.data as CustomerGroup[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/customer-groups", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-groups"] }); setShowForm(false); setForm({ name: "", description: "", color: "blue" }); toast.success("Group created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/customer-groups/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-groups"] }); setShowForm(false); setEditingId(null); setForm({ name: "", description: "", color: "blue" }); toast.success("Group updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/customer-groups/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customer-groups"] }); setDeletingId(null); toast.success("Group deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: CustomerGroup) {
    setForm({ name: row.name, description: row.description || "", color: row.color });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<CustomerGroup>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium"><span className="inline-block w-3 h-3 rounded-full mr-2" style={{ backgroundColor: row.original.color }} />{row.original.name}</span> },
    { accessorKey: "description", header: "Description" },
    { accessorKey: "color", header: "Color", cell: ({ row }) => <span className="text-sm capitalize">{row.original.color}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-brand-600 hover:underline" onClick={() => handleEdit(row.original)}>Edit</button><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Customer Groups" subtitle="Manage customer group classifications"
        actions={<button className="btn-primary text-xs" onClick={() => { setEditingId(null); setForm({ name: "", description: "", color: "blue" }); setShowForm(true); }}>Add Group</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={groups} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No groups" emptyDescription="Create groups to categorize customers." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={editingId ? "Edit Group" : "Add Group"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => (editingId ? updateMutation : createMutation).mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Color</label><select value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))} className="input"><option value="blue">Blue</option><option value="green">Green</option><option value="red">Red</option><option value="yellow">Yellow</option><option value="purple">Purple</option></select></div>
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
