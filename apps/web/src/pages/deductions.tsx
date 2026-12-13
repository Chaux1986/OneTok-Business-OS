import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Deduction { id: string; employeeId: string; name: string; type: string; amount: string; rate: string; frequency: string; isMandatory: boolean; isActive: boolean; }
interface DeductionType { id: string; name: string; category: string; isMandatory: boolean; isPercentage: boolean; defaultRate: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function DeductionsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("employee");
  const [showForm, setShowForm] = useState(false);
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: "", name: "", type: "fixed", amount: "0", rate: "", frequency: "monthly", isMandatory: false, description: "" });
  const [typeForm, setTypeForm] = useState({ name: "", category: "other", isMandatory: false, isPercentage: false, defaultRate: "", description: "" });

  const { data: deductions = [], isLoading } = useQuery({
    queryKey: ["deductions"],
    queryFn: async () => { const { data } = await api.get("/deductions"); return data.data as Deduction[]; },
  });

  const { data: deductionTypes = [], isLoading: typesLoading } = useQuery({
    queryKey: ["deduction-types"],
    queryFn: async () => { const { data } = await api.get("/deductions/types"); return data.data as DeductionType[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/deductions", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deductions"] }); setShowForm(false); toast.success("Deduction created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/deductions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deductions"] }); setDeletingId(null); toast.success("Deduction deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const createTypeMutation = useMutation({
    mutationFn: async (d: typeof typeForm) => api.post("/deductions/types", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deduction-types"] }); setShowTypeForm(false); toast.success("Deduction type created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Deduction>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{row.original.type === "percentage" ? `${row.original.rate || row.original.amount}%` : `PGK ${parseFloat(row.original.amount).toFixed(2)}`}</span> },
    { accessorKey: "isMandatory", header: "Mandatory", cell: ({ row }) => <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${row.original.isMandatory ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{row.original.isMandatory ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  const typeColumns: ColumnDef<DeductionType>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "category", header: "Category" },
    { accessorKey: "isMandatory", header: "Mandatory", cell: ({ row }) => <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${row.original.isMandatory ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>{row.original.isMandatory ? "Yes" : "No"}</span> },
    { accessorKey: "isPercentage", header: "Type", cell: ({ row }) => <span>{row.original.isPercentage ? "Percentage" : "Fixed"}</span> },
    { accessorKey: "defaultRate", header: "Default Rate", cell: ({ row }) => <span className="font-mono">{row.original.defaultRate || "—"}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Deductions" subtitle="Manage employee deductions and recurring amounts."
        actions={activeTab === "employee"
          ? <button className="btn-primary" onClick={() => setShowForm(true)}>New Deduction</button>
          : <button className="btn-primary" onClick={() => setShowTypeForm(true)}>New Type</button>
        }
      />
      <div className="flex gap-4 border-b mb-4" style={{ borderColor: "var(--color-border)" }}>
        {["employee", "types"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`pb-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {tab === "employee" ? "Employee Deductions" : "Deduction Types"}
          </button>
        ))}
      </div>
      {activeTab === "employee" ? (
        <AdvancedDataTable columns={columns} data={deductions} isLoading={isLoading} searchable={true} pageSize={10}
          emptyTitle="No deductions" emptyDescription="Set up deductions for employees."
          emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Deduction</button>}
        />
      ) : (
        <AdvancedDataTable columns={typeColumns} data={deductionTypes} isLoading={typesLoading} searchable={true} pageSize={10}
          emptyTitle="No deduction types" emptyDescription="Create deduction type templates."
        />
      )}
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create Deduction"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || !form.name || createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Union Dues" /></div>
          <div><label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="fixed">Fixed</option><option value="percentage">Percentage</option>
            </select>
          </div>
          {form.type === "fixed" ? (
            <div><label className="label">Amount (PGK)</label><input type="number" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          ) : (
            <div><label className="label">Rate (%)</label><input type="number" step="0.01" value={form.rate} onChange={(e) => setForm((p) => ({ ...p, rate: e.target.value }))} className="input" /></div>
          )}
          <div><label className="label">Mandatory</label>
            <select value={form.isMandatory ? "true" : "false"} onChange={(e) => setForm((p) => ({ ...p, isMandatory: e.target.value === "true" }))} className="select">
              <option value="true">Yes</option><option value="false">No</option>
            </select>
          </div>
        </div>
      </ModalV2>
      <ModalV2 open={showTypeForm} onClose={() => setShowTypeForm(false)} title="Create Deduction Type"
        footer={<><button className="btn-secondary" onClick={() => setShowTypeForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createTypeMutation.mutate(typeForm)} disabled={!typeForm.name || createTypeMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={typeForm.name} onChange={(e) => setTypeForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Health Insurance" /></div>
          <div><label className="label">Category</label>
            <select value={typeForm.category} onChange={(e) => setTypeForm((p) => ({ ...p, category: e.target.value }))} className="select">
              <option value="tax">Tax</option><option value="superannuation">Superannuation</option>
              <option value="insurance">Insurance</option><option value="loan">Loan Repayment</option>
              <option value="union">Union</option><option value="other">Other</option>
            </select>
          </div>
          <div><label className="label">Type</label>
            <select value={typeForm.isPercentage ? "true" : "false"} onChange={(e) => setTypeForm((p) => ({ ...p, isPercentage: e.target.value === "true" }))} className="select">
              <option value="false">Fixed</option><option value="true">Percentage</option>
            </select>
          </div>
          {typeForm.isPercentage && <div><label className="label">Default Rate (%)</label><input type="number" step="0.01" value={typeForm.defaultRate} onChange={(e) => setTypeForm((p) => ({ ...p, defaultRate: e.target.value }))} className="input" /></div>}
          <div><label className="label">Mandatory</label>
            <select value={typeForm.isMandatory ? "true" : "false"} onChange={(e) => setTypeForm((p) => ({ ...p, isMandatory: e.target.value === "true" }))} className="select">
              <option value="true">Yes</option><option value="false">No</option>
            </select>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
