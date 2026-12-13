import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SecurityIncident { id: string; title: string; description: string | null; severity: string; status: string; assignedTo: string | null; }

const emptyForm = { title: "", description: "", severity: "low", status: "open", assignedTo: "" };

export function SecurityIncidentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: incidents = [], isLoading } = useQuery({
    queryKey: ["security-incidents"],
    queryFn: async () => { const { data } = await api.get("/security-incidents"); return data.data as SecurityIncident[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/security-incidents", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-incidents"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Incident created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/security-incidents/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-incidents"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Incident updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/security-incidents/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-incidents"] }); setDeletingId(null); toast.success("Incident deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SecurityIncident) {
    setForm({ title: row.title, description: row.description ?? "", severity: row.severity, status: row.status, assignedTo: row.assignedTo ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SecurityIncident>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "severity", header: "Severity", cell: ({ row }) => <StatusBadge status={row.original.severity.replace("_", " ")} /> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "assignedTo", header: "Assigned To", cell: ({ row }) => <span className="text-sm">{row.original.assignedTo || "—"}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Security Incidents" subtitle="Track security incidents and resolution progress."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Incident</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="security-incidents"
        title="All incidents"
        subtitle="Search, sort, and export incidents"
        columns={columns} data={incidents} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No security incidents" emptyDescription="Manage and track security incidents."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Incident</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Security Incident" : "Create Security Incident"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.title}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Title</label><input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Severity</label><select value={form.severity} onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))} className="select"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div>
          <div><label className="label">Assigned To</label><input value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
