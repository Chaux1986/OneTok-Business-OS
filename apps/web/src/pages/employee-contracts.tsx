import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface EmployeeContract { id: string; employeeId: string; contractType: string; startDate: string; endDate: string; position: string; department: string; salary: string; status: string; isSigned: boolean; terms: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function EmployeeContractsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<EmployeeContract>>({ employeeId: "", contractType: "permanent", startDate: "", endDate: "", position: "", department: "", salary: "", terms: "" });

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ["employee-contracts"],
    queryFn: async () => { const { data } = await api.get("/employee-contracts"); return data.data as EmployeeContract[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<EmployeeContract>) => api.post("/employee-contracts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-contracts"] }); setShowForm(false); toast.success("Contract created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<EmployeeContract> & { id: string }) => api.put(`/employee-contracts/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-contracts"] }); setShowForm(false); toast.success("Contract updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/employee-contracts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-contracts"] }); setDeletingId(null); toast.success("Contract deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<EmployeeContract>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "contractType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.contractType}</span> },
    { accessorKey: "position", header: "Position", cell: ({ row }) => <span className="text-sm">{row.original.position || "—"}</span> },
    { accessorKey: "startDate", header: "Start Date", cell: ({ row }) => <span className="text-sm">{row.original.startDate}</span> },
    { accessorKey: "endDate", header: "End Date", cell: ({ row }) => <span className="text-sm">{row.original.endDate || "—"}</span> },
    { accessorKey: "salary", header: "Salary", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.salary || "0").toLocaleString()}</span> },
    { accessorKey: "isSigned", header: "Signed", cell: ({ row }) => <span className={`text-sm ${row.original.isSigned ? "text-green-600" : "text-amber-600"}`}>{row.original.isSigned ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Employee Contracts" subtitle="Manage employee contracts and renewal dates."
        actions={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", contractType: "permanent", startDate: "", endDate: "", position: "", department: "", salary: "", terms: "" }); setShowForm(true); }}>New Contract</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="employee-contracts"
        title="All contracts"
        subtitle="Search, sort, and export contracts"
        columns={columns} data={contracts} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No contracts" emptyDescription="Create employee employment contracts."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", contractType: "permanent", startDate: "", endDate: "", position: "", department: "", salary: "", terms: "" }); setShowForm(true); }}>Create Contract</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Contract" : "New Contract"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.employeeId || !form.contractType || !form.startDate || createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId || ""} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Contract Type</label><select value={form.contractType || "permanent"} onChange={(e) => setForm((p) => ({ ...p, contractType: e.target.value }))} className="select"><option value="permanent">Permanent</option><option value="fixed_term">Fixed Term</option><option value="casual">Casual</option><option value="probation">Probation</option><option value="internship">Internship</option></select></div>
          <div><label className="label">Position</label><input value={form.position || ""} onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))} className="input" /></div>
          <div><label className="label">Start Date</label><input type="date" value={form.startDate || ""} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" /></div>
          <div><label className="label">End Date</label><input type="date" value={form.endDate || ""} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Department</label><input value={form.department || ""} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="input" /></div>
          <div><label className="label">Salary (PGK)</label><input type="number" step="0.01" value={form.salary || ""} onChange={(e) => setForm((p) => ({ ...p, salary: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Terms & Conditions</label><textarea value={(form as any).terms || ""} onChange={(e) => setForm((p) => ({ ...p, terms: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
