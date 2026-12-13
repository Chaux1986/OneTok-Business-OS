import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Overtime { id: string; employeeId: string; date: string; hours: string; rateMultiplier: string; type: string; status: string; description: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function OvertimePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: "", date: new Date().toISOString().split("T")[0], hours: "1", rateMultiplier: "1.5", type: "time_and_half", description: "" });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["overtime"],
    queryFn: async () => { const { data } = await api.get("/overtime"); return data.data as Overtime[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/overtime", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["overtime"] }); setShowForm(false); toast.success("Overtime entry created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/overtime/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["overtime"] }); setDeletingId(null); toast.success("Overtime entry deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/overtime/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["overtime"] }); toast.success("Overtime approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Overtime>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.date}</span> },
    { accessorKey: "hours", header: "Hours", cell: ({ row }) => <span className="text-sm font-mono">{row.original.hours}</span> },
    { accessorKey: "rateMultiplier", header: "Rate", cell: ({ row }) => <span className="text-sm font-mono">x{row.original.rateMultiplier}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type.replace(/_/g, " ")}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        {row.original.status === "pending" && <button onClick={(e) => { e.stopPropagation(); approveMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-green-600">Approve</button>}
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Overtime" subtitle="Review and approve overtime entries."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Overtime</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="overtime"
        title="All entries"
        subtitle="Search, sort, and export entries"
        columns={columns} data={entries} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No overtime entries" emptyDescription="Record overtime hours for employees."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Entry</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Add Overtime Entry"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || createMutation.isPending}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Date</label><input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div><label className="label">Hours</label><input type="number" step="0.5" value={form.hours} onChange={(e) => setForm((p) => ({ ...p, hours: e.target.value }))} className="input" /></div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="time_and_half">Time & Half (x1.5)</option>
              <option value="double_time">Double Time (x2.0)</option>
              <option value="double_time_and_half">Double Time & Half (x2.5)</option>
            </select>
          </div>
          <div><label className="label">Description</label><input type="text" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
