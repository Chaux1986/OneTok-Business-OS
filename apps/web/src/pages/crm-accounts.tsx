import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface CrmAccount { id: string; name: string; industry: string | null; website: string | null; phone: string | null; email: string | null; billingAddress: string | null; shippingAddress: string | null; type: string; isActive: boolean; notes: string | null; }

const emptyForm = { name: "", industry: "", website: "", phone: "", email: "", billingAddress: "", shippingAddress: "", type: "customer", isActive: true, notes: "" };

export function CrmAccountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["crm-accounts"],
    queryFn: async () => { const { data } = await api.get("/crm-accounts"); return data.data as CrmAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/crm-accounts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["crm-accounts"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Account created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/crm-accounts/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["crm-accounts"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Account updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/crm-accounts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["crm-accounts"] }); setDeletingId(null); toast.success("Account deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: CrmAccount) {
    setForm({ name: row.name, industry: row.industry ?? "", website: row.website ?? "", phone: row.phone ?? "", email: row.email ?? "", billingAddress: row.billingAddress ?? "", shippingAddress: row.shippingAddress ?? "", type: row.type, isActive: row.isActive, notes: row.notes ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<CrmAccount>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "industry", header: "Industry", cell: ({ row }) => <span className="text-sm">{row.original.industry || "—"}</span> },
    { accessorKey: "email", header: "Email", cell: ({ row }) => <span className="text-sm">{row.original.email || "—"}</span> },
    { accessorKey: "phone", header: "Phone", cell: ({ row }) => <span className="text-sm">{row.original.phone || "—"}</span> },
    { accessorKey: "website", header: "Website", cell: ({ row }) => <span className="text-sm">{row.original.website || "—"}</span> },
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
      <PageHeaderV2 title="CRM Accounts" subtitle="Manage CRM accounts and relationships."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Account</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="crm-accounts"
        title="All accounts"
        subtitle="Search, sort, and export accounts"
        columns={columns} data={accounts} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No accounts" emptyDescription="Manage your customers, vendors, and partners."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Account</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Account" : "Create Account"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select"><option value="customer">Customer</option><option value="vendor">Vendor</option><option value="partner">Partner</option><option value="other">Other</option></select></div>
          <div><label className="label">Industry</label><input value={form.industry} onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))} className="input" /></div>
          <div><label className="label">Phone</label><input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input" /></div>
          <div><label className="label">Email</label><input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" /></div>
          <div><label className="label">Website</label><input value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} className="input" /></div>
          <div><label className="label">Billing Address</label><input value={form.billingAddress} onChange={(e) => setForm((p) => ({ ...p, billingAddress: e.target.value }))} className="input" /></div>
          <div><label className="label">Shipping Address</label><input value={form.shippingAddress} onChange={(e) => setForm((p) => ({ ...p, shippingAddress: e.target.value }))} className="input" /></div>
          <div><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
