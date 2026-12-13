import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SalesOrder {
  id: string; number: string; customerId: string;
  date: string; status: string; total: string; currency: string;
}

interface Customer { id: string; code: string; name: string; }

export function SalesOrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerId: "",
    date: new Date().toISOString().split("T")[0],
  });

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["sales-orders"],
    queryFn: async () => { const { data } = await api.get("/sales-orders"); return data.data as SalesOrder[]; },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data as Customer[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/sales-orders", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      setShowForm(false);
      toast.success("Sales order created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/sales-orders/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Sales order updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sales-orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      setDeletingId(null);
      toast.success("Sales order deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  function handleEdit(row: SalesOrder) {
    setForm({
      customerId: row.customerId,
      date: row.date,
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SalesOrder>[] = [
    {
      accessorKey: "number",
      header: "Number",
      cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span>,
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span>,
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(row.original.total)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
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

  return (
    <div className="page-container">
      <PageHeaderV2 title="Sales Orders" subtitle="Create, review, and manage orders."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Sales Order</button>}
      />

      <AdvancedDataTable
        exportable={true}
        exportFilename="sales-orders"
        title="All orders"
        subtitle="Search, sort, and export orders"
        columns={columns}
        data={orders}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        onRowClick={(row) => navigate(`/sales-orders/${row.id}`)}
        emptyTitle="No sales orders yet"
        emptyDescription="Sales orders will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Sales Order</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Sales Order" : "Create Sales Order"}
        size="md"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.customerId || createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Customer</label>
            <select value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))} className="select">
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" />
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
