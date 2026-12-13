import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface SalesPerformance {
  id: string; userId: string; periodStart: string; periodEnd: string;
  totalRevenue: string; totalOrders: string; totalQuotes: string;
  convertedQuotes: string; newCustomers: string; avgOrderValue: string;
}

export function SalesPerformancePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    userId: "", periodStart: "", periodEnd: "", totalRevenue: "0",
    totalOrders: "0", totalQuotes: "0", convertedQuotes: "0",
    newCustomers: "0", avgOrderValue: "0",
  });

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["sales-performance"],
    queryFn: async () => { const { data } = await api.get("/sales-performance"); return data.data as SalesPerformance[]; },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const { data } = await api.get("/users"); return data.data as { id: string; name: string }[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/sales-performance", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-performance"] }); setShowForm(false); toast.success("Performance record created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/sales-performance/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-performance"] }); setShowForm(false); setEditingId(null); toast.success("Performance record updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sales-performance/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sales-performance"] }); setDeletingId(null); toast.success("Performance record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getUserName(id: string) { return users.find((u) => u.id === id)?.name || "—"; }

  function handleEdit(row: SalesPerformance) {
    setForm({
      userId: row.userId, periodStart: row.periodStart, periodEnd: row.periodEnd,
      totalRevenue: row.totalRevenue, totalOrders: row.totalOrders, totalQuotes: row.totalQuotes,
      convertedQuotes: row.convertedQuotes, newCustomers: row.newCustomers, avgOrderValue: row.avgOrderValue,
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SalesPerformance>[] = [
    { accessorKey: "userId", header: "Sales Rep", cell: ({ row }) => <span className="text-sm font-medium">{getUserName(row.original.userId)}</span> },
    { accessorKey: "periodStart", header: "Period Start", cell: ({ row }) => <span className="text-sm">{row.original.periodStart}</span> },
    { accessorKey: "periodEnd", header: "Period End", cell: ({ row }) => <span className="text-sm">{row.original.periodEnd}</span> },
    { accessorKey: "totalRevenue", header: "Revenue", cell: ({ row }) => <span className="text-sm font-mono">{Number(row.original.totalRevenue).toLocaleString()}</span> },
    { accessorKey: "totalOrders", header: "Orders", cell: ({ row }) => <span className="text-sm">{row.original.totalOrders}</span> },
    { accessorKey: "totalQuotes", header: "Quotes", cell: ({ row }) => <span className="text-sm">{row.original.totalQuotes}</span> },
    { accessorKey: "convertedQuotes", header: "Converted", cell: ({ row }) => <span className="text-sm">{row.original.convertedQuotes}</span> },
    { accessorKey: "newCustomers", header: "New Customers", cell: ({ row }) => <span className="text-sm">{row.original.newCustomers}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Sales Performance" subtitle="Review sales performance and progress against targets."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Record</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="sales-performance"
        title="All sales performance records"
        subtitle="Search, sort, and export sales performance records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No performance records" emptyDescription="Track sales performance by creating records."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Record</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Record" : "Create Record"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)}
              disabled={!form.userId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Sales Rep</label>
            <select value={form.userId} onChange={(e) => setForm((p) => ({ ...p, userId: e.target.value }))} className="select">
              <option value="">Select user</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div />
          <div>
            <label className="label">Period Start</label>
            <input type="date" value={form.periodStart} onChange={(e) => setForm((p) => ({ ...p, periodStart: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Period End</label>
            <input type="date" value={form.periodEnd} onChange={(e) => setForm((p) => ({ ...p, periodEnd: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Total Revenue</label>
            <input type="number" value={form.totalRevenue} onChange={(e) => setForm((p) => ({ ...p, totalRevenue: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Total Orders</label>
            <input type="number" value={form.totalOrders} onChange={(e) => setForm((p) => ({ ...p, totalOrders: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Total Quotes</label>
            <input type="number" value={form.totalQuotes} onChange={(e) => setForm((p) => ({ ...p, totalQuotes: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Converted Quotes</label>
            <input type="number" value={form.convertedQuotes} onChange={(e) => setForm((p) => ({ ...p, convertedQuotes: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">New Customers</label>
            <input type="number" value={form.newCustomers} onChange={(e) => setForm((p) => ({ ...p, newCustomers: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Avg Order Value</label>
            <input type="number" value={form.avgOrderValue} onChange={(e) => setForm((p) => ({ ...p, avgOrderValue: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this performance record?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
