import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface Department {
  id: string; name: string; code: string | null; description: string | null;
  parentId: string | null; managerId: string | null;
  isActive: boolean; createdAt: string;
}

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", code: "", description: "", parentId: "", managerId: "" });

  const { data: departments = [], isLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => { const { data } = await api.get("/departments"); return data.data as Department[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => {
      const payload: Record<string, unknown> = { name: d.name };
      if (d.code) payload.code = d.code;
      if (d.description) payload.description = d.description;
      if (d.parentId) payload.parentId = d.parentId;
      if (d.managerId) payload.managerId = d.managerId;
      return api.post("/departments", payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["departments"] }); setShowForm(false); resetForm(); toast.success("Department created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => {
      const payload: Record<string, unknown> = {};
      if (d.name) payload.name = d.name;
      payload.code = d.code || null;
      payload.description = d.description || null;
      payload.parentId = d.parentId || null;
      payload.managerId = d.managerId || null;
      return api.put(`/departments/${editId}`, payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["departments"] }); setShowForm(false); setEditId(null); resetForm(); toast.success("Department updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/departments/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["departments"] }); toast.success("Department deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function resetForm() { setForm({ name: "", code: "", description: "", parentId: "", managerId: "" }); }

  function openEdit(dept: Department) {
    setEditId(dept.id);
    setForm({ name: dept.name, code: dept.code ?? "", description: dept.description ?? "", parentId: dept.parentId ?? "", managerId: dept.managerId ?? "" });
    setShowForm(true);
  }

  const columns: ColumnDef<Department>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "code", header: "Code", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.code || "—"}</span> },
    {
      id: "parent",
      header: "Parent",
      cell: ({ row }) => {
        const parent = departments.find((d) => d.id === row.original.parentId);
        return <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{parent?.name || "—"}</span>;
      },
    },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{row.original.description || "—"}</span> },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${row.original.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{row.original.isActive ? "Active" : "Inactive"}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => openEdit(row.original)} className="text-xs px-2 py-1 rounded" style={{ color: "var(--color-brand)" }}>Edit</button>
          <button onClick={() => { if (confirm("Delete this department?")) deleteMutation.mutate(row.original.id); }} className="text-xs px-2 py-1 rounded" style={{ color: "var(--color-danger)" }}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Departments" subtitle="Manage departments and reporting structure."
        actions={<button className="btn-primary" onClick={() => { setEditId(null); resetForm(); setShowForm(true); }}>Add Department</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="departments"
        title="All departments"
        subtitle="Search, sort, and export departments"
        columns={columns} data={departments} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No departments yet" emptyDescription="Departments help organize your company structure."
        emptyAction={<button className="btn-primary" onClick={() => { setEditId(null); resetForm(); setShowForm(true); }}>Add Department</button>} />

      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditId(null); resetForm(); }} title={editId ? "Edit Department" : "Add Department"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditId(null); resetForm(); }}>Cancel</button>
            <button className="btn-primary" onClick={() => (editId ? updateMutation : createMutation).mutate(form)} disabled={!form.name || createMutation.isPending}>
              {editId ? "Update" : "Create"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Department name" required />
          </div>
          <div>
            <label className="label">Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" placeholder="e.g. FIN" />
          </div>
          <div>
            <label className="label">Parent Department</label>
            <select value={form.parentId} onChange={(e) => setForm((p) => ({ ...p, parentId: e.target.value }))} className="select">
              <option value="">None (top-level)</option>
              {departments.filter((d) => d.id !== editId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
