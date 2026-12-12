import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Customer {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; creditLimit: string; isActive: boolean;
}

export function CustomersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", email: "", phone: "", address: "", creditLimit: "0" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/customers", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setShowForm(false);
      setForm({ code: "", name: "", email: "", phone: "", address: "", creditLimit: "0" });
      toast.success("Customer created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/customers/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ code: "", name: "", email: "", phone: "", address: "", creditLimit: "0" });
      toast.success("Customer updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/customers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["customers"] }); setDeletingId(null); toast.success("Customer deleted"); },
    onError: () => toast.error("Failed to delete customer"),
  });

  function handleEdit(row: Customer) {
    setForm({ code: row.code, name: row.name, email: row.email ?? "", phone: row.phone ?? "", address: row.address ?? "", creditLimit: row.creditLimit });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.code}</span>,
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <Link to={`/customers/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link>,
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

  const activeCount = customers.filter((c) => c.isActive).length;
  const withEmailCount = customers.filter((c) => !!c.email).length;
  const totalCreditLimit = customers.reduce((s, c) => s + Number(c.creditLimit || 0), 0);

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Customers"
        subtitle="Manage customer records, contact details, and account status."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Customer</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total customers", value: String(customers.length), note: "All customer records", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "Ready for transactions", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "With email", value: String(withEmailCount), note: "Contactable by email", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Credit limit", value: `PGK ${totalCreditLimit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, note: "Combined limit", tone: "text-slate-900 dark:text-slate-100" },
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
        data={customers}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="customers"
        title="All customers"
        subtitle="Search, review, and manage customer accounts"
        emptyTitle="No customers yet"
        emptyDescription="Add your first customer to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Customer</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Customer" : "Create Customer"}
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
          <div>
            <label className="label">Credit Limit</label>
            <input type="number" value={form.creditLimit} onChange={(e) => setForm((p) => ({ ...p, creditLimit: e.target.value }))} className="input" />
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
