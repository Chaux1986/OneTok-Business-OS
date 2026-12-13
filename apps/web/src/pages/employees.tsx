import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Employee {
  id: string; employeeNumber: string; firstName: string; lastName: string;
  department: string | null; position: string | null; employmentType: string;
  payFrequency: string; baseSalary: string; isActive: boolean;
  email: string | null; dateOfBirth: string | null; startDate: string | null;
}

export function EmployeesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ employeeNumber: "", firstName: "", lastName: "", email: "", department: "", position: "", employmentType: "full_time", payFrequency: "monthly", baseSalary: "", startDate: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/employees", { ...d, baseSalary: d.baseSalary || "0" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employees"] }); setShowForm(false); setForm({ employeeNumber: "", firstName: "", lastName: "", email: "", department: "", position: "", employmentType: "full_time", payFrequency: "monthly", baseSalary: "", startDate: "" }); toast.success("Employee created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/employees/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ employeeNumber: "", firstName: "", lastName: "", email: "", department: "", position: "", employmentType: "full_time", payFrequency: "monthly", baseSalary: "", startDate: "" });
      toast.success("Employee updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/employees/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employees"] }); setDeletingId(null); toast.success("Employee deleted"); },
    onError: () => toast.error("Failed to delete employee"),
  });

  function handleEdit(row: Employee) {
    setForm({ employeeNumber: row.employeeNumber, firstName: row.firstName, lastName: row.lastName, email: row.email ?? "", department: row.department ?? "", position: row.position ?? "", employmentType: row.employmentType, payFrequency: row.payFrequency, baseSalary: row.baseSalary, startDate: row.startDate ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Employee>[] = [
    { accessorKey: "employeeNumber", header: "Emp #", cell: (info) => <span className="text-sm font-mono font-medium text-brand-600">{info.getValue<string>()}</span> },
    { accessorKey: "firstName", header: "Name", cell: ({ row }) => <Link to={`/employees/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.firstName} {row.original.lastName}</Link> },
    { accessorKey: "department", header: "Department", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    { accessorKey: "position", header: "Position", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>() || "—"}</span> },
    { accessorKey: "employmentType", header: "Type", cell: (info) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{(info.getValue<string>()).replace("_", " ")}</span> },
    { accessorKey: "payFrequency", header: "Pay Freq.", cell: (info) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>()}</span> },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: (info) => <StatusBadge status={info.getValue<boolean>() ? "active" : "inactive"} />,
    },
    {
      id: "actions",
      header: "",
      cell: (info) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(info.row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(info.row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  const activeCount = employees.filter((e) => e.isActive).length;
  const fullTimeCount = employees.filter((e) => e.employmentType === "full_time").length;
  const departments = new Set(employees.map((e) => e.department).filter(Boolean)).size;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Employees"
        subtitle="Manage your team, roles, and payroll-ready employee records."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Employee</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total employees", value: String(employees.length), note: "All staff records", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "Currently active", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Full-time", value: String(fullTimeCount), note: "Full-time staff", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Departments", value: String(departments), note: "Teams represented", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable
        columns={columns}
        data={employees}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="employees"
        title="All employees"
        subtitle="Search and manage employee records"
        emptyTitle="No employees yet"
        emptyDescription="Add your first employee to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Employee</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Employee" : "Create Employee"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.employeeNumber || !form.firstName || !form.lastName || !form.startDate}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Employee #</label>
            <input value={form.employeeNumber} onChange={(e) => setForm((p) => ({ ...p, employeeNumber: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">First Name</label>
            <input value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Last Name</label>
            <input value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Department</label>
            <input value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Position</label>
            <input value={form.position} onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Employment Type</label>
            <select value={form.employmentType} onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))} className="select">
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="casual">Casual</option>
              <option value="contract">Contract</option>
            </select>
          </div>
          <div>
            <label className="label">Pay Frequency</label>
            <select value={form.payFrequency} onChange={(e) => setForm((p) => ({ ...p, payFrequency: e.target.value }))} className="select">
              <option value="weekly">Weekly</option>
              <option value="fortnightly">Fortnightly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label className="label">Annual Salary (PGK)</label>
            <input type="number" value={form.baseSalary} onChange={(e) => setForm((p) => ({ ...p, baseSalary: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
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
