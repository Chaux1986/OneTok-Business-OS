import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface Warehouse {
  id: string; name: string; code: string; address: string | null; isActive: boolean; createdAt: string;
}

export function WarehousesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Warehouse | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", code: "", address: "" });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => { const { data } = await api.get("/warehouses"); return data.data as Warehouse[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/warehouses", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["warehouses"] }); setShowForm(false); setForm({ name: "", code: "", address: "" }); toast.success("Warehouse created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, d }: { id: string; d: Record<string, unknown> }) => api.put(`/warehouses/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["warehouses"] }); setShowForm(false); setEditItem(null); setForm({ name: "", code: "", address: "" }); toast.success("Warehouse updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/warehouses/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["warehouses"] }); setDeleteId(null); toast.success("Warehouse deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function openEdit(item: Warehouse) {
    setEditItem(item);
    setForm({ name: item.name, code: item.code, address: item.address ?? "" });
    setShowForm(true);
  }

  const columns: ColumnDef<Warehouse>[] = [
    { accessorKey: "code", header: "Code", cell: ({ row }) => <span className="font-mono text-sm" style={{ color: "var(--color-text)" }}>{row.original.code}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="font-medium text-sm" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "address", header: "Address", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.address || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => row.original.isActive ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 font-medium">Active</span> : <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 font-medium">Inactive</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-1">
        <button className="btn-ghost text-xs" onClick={() => openEdit(row.original)}>Edit</button>
        <button className="btn-ghost text-xs text-red-500" onClick={() => setDeleteId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Warehouses" subtitle="Manage warehouse and storage locations."
        actions={<button className="btn-primary" onClick={() => { setEditItem(null); setForm({ name: "", code: "", address: "" }); setShowForm(true); }}>New Warehouse</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="warehouses"
        title="All locations"
        subtitle="Search, sort, and export locations"
        columns={columns} data={items} isLoading={isLoading} searchable={true} pageSize={15}
        emptyTitle="No warehouses" emptyDescription="Create your first warehouse to start tracking stock locations."
        emptyAction={<button className="btn-primary" onClick={() => { setShowForm(true); }}>New Warehouse</button>} />

      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditItem(null); }} title={editItem ? "Edit Warehouse" : "New Warehouse"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditItem(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => {
              if (editItem) updateMutation.mutate({ id: editItem.id, d: form });
              else createMutation.mutate(form);
            }} disabled={!form.name || !form.code || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : editItem ? "Update" : "Create"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Code</label>
            <input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className="input" placeholder="WH-001" />
          </div>
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Main Warehouse" />
          </div>
          <div className="col-span-2">
            <label className="label">Address</label>
            <textarea value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog open={!!deleteId} title="Delete warehouse?" message="This action cannot be undone." onConfirm={() => deleteMutation.mutate(deleteId!)} onClose={() => setDeleteId(null)} />
    </div>
  );
}
