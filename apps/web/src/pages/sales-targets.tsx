import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SalesTarget {
  id: string; name: string; assignedTo: string; periodType: string;
  periodStart: string; periodEnd: string; targetRevenue: string; targetOrders: string;
  targetNewCustomers: string; actualRevenue: string; actualOrders: string;
  actualNewCustomers: string; status: string; notes: string | null;
}

export function SalesTargetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", assignedTo: "", periodType: "monthly",
    periodStart: "", periodEnd: "", targetRevenue: "0", targetOrders: "0",
    targetNewCustomers: "0", notes: "",
  });

  const { data: targets = [], isLoading } = useQuery({
    queryKey: ["sales-targets"],
    queryFn: async () => { const { data } = await api.get("/sales-targets"); return data.data as SalesTarget[]; },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const { data } = await api.get("/users"); return data.data as { id: string; name: string }[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/sales-targets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-targets"] }); setShowForm(false); toast.success("Sales target created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/sales-targets/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-targets"] }); setShowForm(false); setEditingId(null); toast.success("Sales target updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sales-targets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-targets"] }); setDeletingId(null); toast.success("Sales target deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getUserName(id: string) { return users.find((u) => u.id === id)?.name || "—"; }

  function handleEdit(row: SalesTarget) {
    setForm({
      name: row.name, assignedTo: row.assignedTo, periodType: row.periodType,
      periodStart: row.periodStart, periodEnd: row.periodEnd,
      targetRevenue: row.targetRevenue, targetOrders: row.targetOrders,
      targetNewCustomers: row.targetNewCustomers, notes: row.notes ?? "",
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SalesTarget>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "assignedTo", header: "Assignee", cell: ({ row }) => <span className="text-sm">{getUserName(row.original.assignedTo)}</span> },
    { accessorKey: "periodType", header: "Period", cell: ({ row }) => <span className="text-sm capitalize">{row.original.periodType}</span> },
    { accessorKey: "periodStart", header: "Start", cell: ({ row }) => <span className="text-sm">{row.original.periodStart}</span> },
    { accessorKey: "periodEnd", header: "End", cell: ({ row }) => <span className="text-sm">{row.original.periodEnd}</span> },
    { accessorKey: "targetRevenue", header: "Target", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.targetRevenue).toLocaleString()}</span> },
    { accessorKey: "actualRevenue", header: "Actual", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.actualRevenue).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Sales Targets" subtitle="Set and track sales targets by period."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Target</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="sales-targets"
        title="All targets"
        subtitle="Search, sort, and export targets"
        columns={columns} data={targets} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No sales targets" emptyDescription="Create your first sales target to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Target</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Target" : "Create Target"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)}
              disabled={!form.name || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Target Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Q1 2026 Sales Target" />
          </div>
          <div>
            <label className="label">Assignee</label>
            <select value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))} className="select">
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Period Type</label>
            <select value={form.periodType} onChange={(e) => setForm((p) => ({ ...p, periodType: e.target.value }))} className="select">
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.periodStart} onChange={(e) => setForm((p) => ({ ...p, periodStart: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input type="date" value={form.periodEnd} onChange={(e) => setForm((p) => ({ ...p, periodEnd: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Target Revenue</label>
            <input type="number" value={form.targetRevenue} onChange={(e) => setForm((p) => ({ ...p, targetRevenue: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Target Orders</label>
            <input type="number" value={form.targetOrders} onChange={(e) => setForm((p) => ({ ...p, targetOrders: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Target New Customers</label>
            <input type="number" value={form.targetNewCustomers} onChange={(e) => setForm((p) => ({ ...p, targetNewCustomers: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this target?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
