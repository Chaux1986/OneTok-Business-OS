import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Query { id: string; name: string; description: string | null; queryText: string; dataSource: string | null; isActive: boolean; }

const emptyForm = { name: "", description: "", queryText: "", dataSource: "", isActive: true };

export function QueriesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: queries = [], isLoading } = useQuery({
    queryKey: ["queries"],
    queryFn: async () => { const { data } = await api.get("/queries"); return data.data as Query[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/queries", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["queries"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Query created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/queries/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["queries"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Query updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/queries/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["queries"] }); setDeletingId(null); toast.success("Query deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Query) {
    setForm({ name: row.name, description: row.description ?? "", queryText: row.queryText, dataSource: row.dataSource ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Query>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "dataSource", header: "Data Source", cell: ({ row }) => <span className="text-sm">{row.original.dataSource || "—"}</span> },
    { accessorKey: "queryText", header: "Query", cell: ({ row }) => <span className="text-sm font-mono">{row.original.queryText}</span> },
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
      <PageHeaderV2 title="Queries" subtitle="Save and manage reusable data queries."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Query</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="queries"
        title="All queries"
        subtitle="Search, sort, and export queries"
        columns={columns} data={queries} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No queries" emptyDescription="Save and reuse queries across data sources."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Query</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Query" : "Create Query"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.queryText}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Data Source</label><input value={form.dataSource} onChange={(e) => setForm((p) => ({ ...p, dataSource: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Query Text</label><textarea value={form.queryText} onChange={(e) => setForm((p) => ({ ...p, queryText: e.target.value }))} className="input" rows={4} /></div>
          <div className="col-span-2"><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
