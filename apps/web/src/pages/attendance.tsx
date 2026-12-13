import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Attendance { id: string; employeeId: string; date: string; clockIn: string; clockOut: string; status: string; notes: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function AttendancePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Attendance>>({ employeeId: "", date: new Date().toISOString().split("T")[0], status: "present", clockIn: "", clockOut: "", notes: "" });
  const [dateFilter, setDateFilter] = useState("");

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["attendance", dateFilter],
    queryFn: async () => { const params = dateFilter ? { date: dateFilter } : {}; const { data } = await api.get("/attendance", { params }); return data.data as Attendance[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<Attendance>) => api.post("/attendance", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["attendance"] }); setShowForm(false); toast.success("Attendance recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<Attendance> & { id: string }) => api.put(`/attendance/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["attendance"] }); setShowForm(false); toast.success("Attendance updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/attendance/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["attendance"] }); setDeletingId(null); toast.success("Record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Attendance>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.date}</span> },
    { accessorKey: "clockIn", header: "Clock In", cell: ({ row }) => <span className="text-sm font-mono">{row.original.clockIn || "—"}</span> },
    { accessorKey: "clockOut", header: "Clock Out", cell: ({ row }) => <span className="text-sm font-mono">{row.original.clockOut || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Attendance" subtitle="Review attendance records and daily check-ins."
        actions={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", date: new Date().toISOString().split("T")[0], status: "present", clockIn: "", clockOut: "", notes: "" }); setShowForm(true); }}>Record Attendance</button>}
      />
      <div className="flex items-center gap-2 mb-4">
        <label className="text-sm text-gray-500">Filter by date:</label>
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="input max-w-[200px]" />
        {dateFilter && <button className="btn-ghost text-xs" onClick={() => setDateFilter("")}>Clear</button>}
      </div>
      <AdvancedDataTable
        exportable={true}
        exportFilename="attendance"
        title="All attendance records"
        subtitle="Search, sort, and export attendance records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={15}
        emptyTitle="No attendance records" emptyDescription="Record employee attendance."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", date: new Date().toISOString().split("T")[0], status: "present", clockIn: "", clockOut: "", notes: "" }); setShowForm(true); }}>Record Attendance</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Attendance" : "Record Attendance"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.employeeId || createMutation.isPending}>{form.id ? "Update" : "Save"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId || ""} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Date</label><input type="date" value={form.date || ""} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status || "present"} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select">
            <option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="half_day">Half Day</option><option value="leave">Leave</option><option value="holiday">Holiday</option>
          </select></div>
          <div><label className="label">Clock In</label><input type="time" value={form.clockIn || ""} onChange={(e) => setForm((p) => ({ ...p, clockIn: e.target.value }))} className="input" /></div>
          <div><label className="label">Clock Out</label><input type="time" value={form.clockOut || ""} onChange={(e) => setForm((p) => ({ ...p, clockOut: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
