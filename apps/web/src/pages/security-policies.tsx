import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SecurityPolicy { id: string; name: string; description: string | null; category: string; policyText: string | null; isActive: boolean; }

const emptyForm = { name: "", description: "", category: "access", policyText: "", isActive: true };

export function SecurityPoliciesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: policies = [], isLoading } = useQuery({
    queryKey: ["security-policies"],
    queryFn: async () => { const { data } = await api.get("/security-policies"); return data.data as SecurityPolicy[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/security-policies", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-policies"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Policy created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/security-policies/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-policies"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Policy updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/security-policies/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-policies"] }); setDeletingId(null); toast.success("Policy deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SecurityPolicy) {
    setForm({ name: row.name, description: row.description ?? "", category: row.category, policyText: row.policyText ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SecurityPolicy>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm capitalize">{row.original.category}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "policyText", header: "Policy Text", cell: ({ row }) => <span className="text-sm">{row.original.policyText || "—"}</span> },
    { accessorKey: "isActive", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Security Policies" subtitle="Maintain security policies and enforcement rules."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Policy</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="security-policies"
        title="All policies"
        subtitle="Search, sort, and export policies"
        columns={columns} data={policies} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No policies" emptyDescription="Define and manage security policies."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Policy</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Policy" : "Create Policy"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Category</label><select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="select"><option value="password">Password</option><option value="access">Access</option><option value="network">Network</option><option value="data">Data</option><option value="privacy">Privacy</option><option value="other">Other</option></select></div>
          <div className="col-span-2"><label className="label">Description</label><input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Policy Text</label><textarea value={form.policyText} onChange={(e) => setForm((p) => ({ ...p, policyText: e.target.value }))} className="input" rows={4} /></div>
          <div className="flex items-center gap-2 pt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="rounded" /><label className="text-sm">Active</label></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
