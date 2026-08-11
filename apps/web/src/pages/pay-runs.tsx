import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";
import { useNavigate } from "react-router-dom";

interface PayRun {
  id: string; number: string; name: string; startDate: string;
  endDate: string; payDate: string; status: string;
  employeeCount: number; totalGross: string; totalTax: string;
  totalDeductions: string; totalNet: string;
}

export function PayRunsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", startDate: "", endDate: "", payDate: "" });

  const { data: payRuns = [], isLoading } = useQuery({
    queryKey: ["pay-runs"],
    queryFn: async () => { const { data } = await api.get("/pay-runs"); return data.data as PayRun[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/pay-runs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); setShowForm(false); setEditingId(null); setForm({ name: "", startDate: "", endDate: "", payDate: "" }); toast.success("Pay run created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & typeof form) => api.put(`/pay-runs/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); setShowForm(false); setEditingId(null); setForm({ name: "", startDate: "", endDate: "", payDate: "" }); toast.success("Pay run updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/pay-runs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); setDeletingId(null); toast.success("Pay run deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/pay-runs/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); toast.success("Pay run approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const processMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/pay-runs/${id}/process`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); toast.success("Pay run processed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: PayRun) {
    setForm({ name: row.name, startDate: row.startDate, endDate: row.endDate, payDate: row.payDate });
    setEditingId(row.id);
    setShowForm(true);
  }

  const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  const columns: ColumnDef<PayRun>[] = [
    { accessorKey: "number", header: "Number", cell: (info) => <span className="text-sm font-mono font-medium text-brand-600">{info.getValue<string>()}</span> },
    { accessorKey: "name", header: "Name", cell: (info) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{info.getValue<string>()}</span> },
    { accessorKey: "payDate", header: "Pay Date", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>()}</span> },
    { accessorKey: "employeeCount", header: "Employees", cell: (info) => <span className="text-sm text-center" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<number>()}</span> },
    {
      accessorKey: "totalGross",
      header: "Gross",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "totalTax",
      header: "Tax",
      cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "totalNet",
      header: "Net",
      cell: (info) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(info.getValue<string>())}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusBadge status={info.getValue<string>()} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <button onClick={(e) => { e.stopPropagation(); handleEdit(r); }} className="btn-ghost text-xs">Edit</button>
            <button onClick={(e) => { e.stopPropagation(); setDeletingId(r.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
            {r.status === "draft" && <button onClick={(e) => { e.stopPropagation(); approveMutation.mutate(r.id); }} className="text-xs text-brand-600 hover:text-brand-700 font-medium">Approve</button>}
            {r.status === "approved" && <button onClick={(e) => { e.stopPropagation(); processMutation.mutate(r.id); }} className="text-xs text-success-600 hover:text-success-700 font-medium">Process</button>}
          </div>
        );
      },
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Pay Runs"
        subtitle={`${payRuns.length} pay runs`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Pay Run</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            columns={columns}
            data={payRuns}
            searchable={true}
            pageSize={10}
            onRowClick={(row) => navigate(`/pay-runs/${row.id}`)}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Pay Run" : "Create Pay Run"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            {editingId ? (
              <button className="btn-primary" onClick={() => updateMutation.mutate({ id: editingId, ...form })} disabled={!form.name || !form.startDate || !form.endDate || !form.payDate}>
                Update
              </button>
            ) : (
              <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.startDate || !form.endDate || !form.payDate}>
                Generate Pay Run
              </button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Pay Date</label>
            <input type="date" value={form.payDate} onChange={(e) => setForm((p) => ({ ...p, payDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Period Start</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Period End</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" />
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
