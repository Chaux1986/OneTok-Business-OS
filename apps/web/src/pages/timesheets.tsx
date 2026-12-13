import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface Timesheet {
  id: string; employeeId: string; date: string; startTime: string | null; endTime: string | null;
  breakDuration: number; totalHours: string; description: string | null; status: string;
  projectId: string | null; createdAt: string;
}

interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function TimesheetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    employeeId: "", date: "", startTime: "", endTime: "", breakDuration: 0,
    totalHours: "0", description: "", projectId: "",
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["timesheets"],
    queryFn: async () => { const { data } = await api.get("/timesheets"); return data.data as Timesheet[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-all"],
    queryFn: async () => { const { data } = await api.get("/employees?limit=1000"); return (data.data?.data ?? data.data) as Employee[]; },
  });

  const empMap = new Map(employees.map((e) => [e.id, e]));

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/timesheets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["timesheets"] }); setShowForm(false); resetForm(); toast.success("Timesheet created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, d }: { id: string; d: Record<string, unknown> }) => api.put(`/timesheets/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["timesheets"] }); setShowForm(false); setEditId(null); resetForm(); toast.success("Timesheet updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/timesheets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["timesheets"] }); setDeleteId(null); toast.success("Timesheet deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/timesheets/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["timesheets"] }); toast.success("Timesheet approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function resetForm() { setForm({ employeeId: "", date: "", startTime: "", endTime: "", breakDuration: 0, totalHours: "0", description: "", projectId: "" }); }

  function openEdit(item: Timesheet) {
    setEditId(item.id);
    setForm({
      employeeId: item.employeeId, date: item.date, startTime: item.startTime ?? "",
      endTime: item.endTime ?? "", breakDuration: item.breakDuration,
      totalHours: item.totalHours, description: item.description ?? "", projectId: item.projectId ?? "",
    });
    setShowForm(true);
  }

  const columns: ColumnDef<Timesheet>[] = [
    { id: "employee", header: "Employee", cell: ({ row }) => {
      const e = empMap.get(row.original.employeeId);
      return <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{e ? `${e.firstName} ${e.lastName}` : row.original.employeeId.slice(0, 8)}</span>;
    }},
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "totalHours", header: "Hours", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{row.original.totalHours}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.description || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => {
      const s = row.original.status;
      const color = s === "approved" ? "text-green-600 bg-green-500/10" : s === "draft" ? "text-yellow-600 bg-yellow-500/10" : "text-blue-600 bg-blue-500/10";
      return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${color}`}>{s}</span>;
    }},
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-1">
        {row.original.status === "draft" && <button className="btn-ghost text-xs text-green-600" onClick={() => approveMutation.mutate(row.original.id)}>Approve</button>}
        <button className="btn-ghost text-xs" onClick={() => openEdit(row.original)}>Edit</button>
        <button className="btn-ghost text-xs text-red-500" onClick={() => setDeleteId(row.original.id)}>Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Timesheets" subtitle="Review employee timesheets and hours."
        actions={<button className="btn-primary" onClick={() => { setEditId(null); resetForm(); setShowForm(true); }}>New Entry</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="timesheets"
        title="All entries"
        subtitle="Search, sort, and export entries"
        columns={columns} data={items} isLoading={isLoading} searchable={true} pageSize={20}
        emptyTitle="No timesheets" emptyDescription="Track employee working hours."
        emptyAction={<button className="btn-primary" onClick={() => { setShowForm(true); }}>New Entry</button>} />

      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditId(null); }} title={editId ? "Edit Timesheet" : "New Timesheet"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => {
              if (editId) updateMutation.mutate({ id: editId, d: form });
              else createMutation.mutate(form);
            }} disabled={!form.employeeId || !form.date || !form.totalHours || createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : editId ? "Update" : "Create"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select" required>
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} — {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Total Hours</label>
            <input type="number" step="0.5" value={form.totalHours} onChange={(e) => setForm((p) => ({ ...p, totalHours: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Time</label>
            <input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">End Time</label>
            <input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog open={!!deleteId} title="Delete timesheet?" message="This action cannot be undone." onConfirm={() => deleteMutation.mutate(deleteId!)} onClose={() => setDeleteId(null)} />
    </div>
  );
}
