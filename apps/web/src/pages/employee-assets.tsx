import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface EmployeeAsset { id: string; employeeId: string; assetName: string; assetType: string; serialNumber: string; value: string; assignedDate: string; returnedDate: string; condition: string; status: string; notes: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function EmployeeAssetsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<EmployeeAsset>>({ employeeId: "", assetName: "", assetType: "laptop", serialNumber: "", value: "0", assignedDate: new Date().toISOString().split("T")[0], condition: "good", notes: "" });

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["employee-assets"],
    queryFn: async () => { const { data } = await api.get("/employee-assets"); return data.data as EmployeeAsset[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<EmployeeAsset>) => api.post("/employee-assets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-assets"] }); setShowForm(false); toast.success("Asset assigned"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const returnMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/employee-assets/${id}/return`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-assets"] }); toast.success("Asset returned"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/employee-assets/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["employee-assets"] }); setDeletingId(null); toast.success("Record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<EmployeeAsset>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "assetName", header: "Asset", cell: ({ row }) => <span className="text-sm font-medium">{row.original.assetName}</span> },
    { accessorKey: "assetType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.assetType}</span> },
    { accessorKey: "serialNumber", header: "Serial #", cell: ({ row }) => <span className="text-sm font-mono">{row.original.serialNumber || "—"}</span> },
    { accessorKey: "value", header: "Value", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.value || "0").toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        {row.original.status === "assigned" && <button onClick={(e) => { e.stopPropagation(); returnMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-blue-600">Return</button>}
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Employee Assets" subtitle="Track assets assigned to employees."
        actions={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", assetName: "", assetType: "laptop", serialNumber: "", value: "0", assignedDate: new Date().toISOString().split("T")[0], condition: "good", notes: "" }); setShowForm(true); }}>Assign Asset</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="employee-assets"
        title="All assignments"
        subtitle="Search, sort, and export assignments"
        columns={columns} data={assets} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No assets assigned" emptyDescription="Track company assets assigned to employees."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", assetName: "", assetType: "laptop", serialNumber: "", value: "0", assignedDate: new Date().toISOString().split("T")[0], condition: "good", notes: "" }); setShowForm(true); }}>Assign Asset</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Assign Asset to Employee"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || !form.assetName || createMutation.isPending}>Assign</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId || ""} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select"><option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Asset Name</label><input value={form.assetName || ""} onChange={(e) => setForm((p) => ({ ...p, assetName: e.target.value }))} className="input" placeholder="e.g. Dell Latitude 5540" /></div>
          <div><label className="label">Asset Type</label><select value={form.assetType || "laptop"} onChange={(e) => setForm((p) => ({ ...p, assetType: e.target.value }))} className="select"><option value="laptop">Laptop</option><option value="desktop">Desktop</option><option value="monitor">Monitor</option><option value="phone">Phone</option><option value="tablet">Tablet</option><option value="vehicle">Vehicle</option><option value="furniture">Furniture</option><option value="other">Other</option></select></div>
          <div><label className="label">Serial Number</label><input value={form.serialNumber || ""} onChange={(e) => setForm((p) => ({ ...p, serialNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Value (PGK)</label><input type="number" step="0.01" value={form.value || "0"} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} className="input" /></div>
          <div><label className="label">Assigned Date</label><input type="date" value={form.assignedDate || ""} onChange={(e) => setForm((p) => ({ ...p, assignedDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Condition</label><select value={form.condition || "good"} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))} className="select"><option value="new">New</option><option value="good">Good</option><option value="fair">Fair</option><option value="poor">Poor</option><option value="damaged">Damaged</option></select></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={(form as any).notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
