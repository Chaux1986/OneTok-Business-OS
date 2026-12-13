import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface WorkOrder {
  id: string; number: string; productName: string; quantityPlanned: number;
  quantityProduced: number; status: string; priority: string;
  dueDate: string | null; estimatedCost: string; actualCost: string;
}

export function WorkOrdersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ productName: "", description: "", quantityPlanned: 1, priority: "medium", dueDate: "", estimatedCost: "0" });

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["work-orders"],
    queryFn: async () => { const { data } = await api.get("/work-orders"); return data.data as WorkOrder[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/work-orders", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-orders"] }); setShowForm(false); setEditingId(null); setForm({ productName: "", description: "", quantityPlanned: 1, priority: "medium", dueDate: "", estimatedCost: "0" }); toast.success("Work order created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/work-orders/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-orders"] }); setShowForm(false); setEditingId(null); setForm({ productName: "", description: "", quantityPlanned: 1, priority: "medium", dueDate: "", estimatedCost: "0" }); toast.success("Work order updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/work-orders/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-orders"] }); setDeletingId(null); toast.success("Work order deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const startMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/work-orders/${id}/start`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["work-orders"] }); toast.success("Work order started"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: WorkOrder) {
    setForm({ productName: row.productName, description: "", quantityPlanned: row.quantityPlanned, priority: row.priority, dueDate: row.dueDate ?? "", estimatedCost: row.estimatedCost });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WorkOrder>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <Link to={`/work-orders/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    { accessorKey: "productName", header: "Product", cell: (info) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{info.getValue<string>()}</span> },
    { accessorKey: "quantityPlanned", header: "Qty", cell: (info) => <span className="text-sm text-center" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<number>()}</span> },
    { accessorKey: "quantityProduced", header: "Produced", cell: (info) => <span className="text-sm text-center font-medium" style={{ color: "var(--color-text)" }}>{info.getValue<number>()}</span> },
    { accessorKey: "priority", header: "Priority", cell: (info) => <span className="text-sm text-center capitalize" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>()}</span> },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusBadge status={(info.getValue<string>()).replace("_", " ")} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          {row.original.status === "draft"
            ? <button onClick={(e) => { e.stopPropagation(); startMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-brand-600">Start</button>
            : null}
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Work Orders" subtitle="Create, review, and manage work orders."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Work Order</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="work-orders"
            title="All work orders"
            subtitle="Search, sort, and export work orders"
            columns={columns}
            data={orders}
            searchable={true}
            pageSize={10}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Work Order" : "Create Work Order"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.productName}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Product Name</label>
            <input value={form.productName} onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" value={form.quantityPlanned} onChange={(e) => setForm((p) => ({ ...p, quantityPlanned: Number(e.target.value) }))} className="input" />
          </div>
          <div>
            <label className="label">Priority</label>
            <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="select">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Estimated Cost (PGK)</label>
            <input type="number" value={form.estimatedCost} onChange={(e) => setForm((p) => ({ ...p, estimatedCost: e.target.value }))} className="input" />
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
