import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Contact {
  id: string; firstName: string; lastName: string;
  email: string | null; phone: string | null; company: string | null;
  position: string | null; type: string; isActive: boolean;
}

export function ContactsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", company: "", position: "", type: "contact" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ["contacts"],
    queryFn: async () => { const { data } = await api.get("/contacts"); return data.data as Contact[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/contacts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); setShowForm(false); setForm({ firstName: "", lastName: "", email: "", phone: "", company: "", position: "", type: "contact" }); toast.success("Contact created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/contacts/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); setShowForm(false); setEditingId(null); setForm({ firstName: "", lastName: "", email: "", phone: "", company: "", position: "", type: "contact" }); toast.success("Contact updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/contacts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); setDeletingId(null); toast.success("Contact deleted"); },
    onError: () => toast.error("Failed to delete"),
  });

  const columns: ColumnDef<Contact>[] = [
    { accessorKey: "firstName", header: "Name", cell: ({ row }) => <Link to={`/contacts/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.firstName} {row.original.lastName}</Link> },
    { accessorKey: "email", header: "Email", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    { accessorKey: "phone", header: "Phone", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    { accessorKey: "company", header: "Company", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: (info) => <StatusBadge status={info.getValue<boolean>() ? "active" : "inactive"} />,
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

  function handleEdit(row: Contact) {
    setForm({ firstName: row.firstName, lastName: row.lastName, email: row.email ?? "", phone: row.phone ?? "", company: row.company ?? "", position: row.position ?? "", type: row.type });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2 title="Contacts" subtitle="Create, review, and manage contacts."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Contact</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="contacts"
            title="All contacts"
            subtitle="Search, sort, and export contacts"
            columns={columns}
            data={contacts}
            searchable={true}
            pageSize={10}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Contact" : "Create Contact"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.firstName || !form.lastName}>
              {editingId ? "Update" : "Create"}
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
            <input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Company</label>
            <input value={form.company} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Position</label>
            <input value={form.position} onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))} className="input" />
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
