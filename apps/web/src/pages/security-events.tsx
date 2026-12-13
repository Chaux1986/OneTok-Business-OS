import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SecurityEvent { id: string; eventType: string; severity: string; source: string | null; details: string | null; occurredAt: string | null; }

const emptyForm = { eventType: "", severity: "info", source: "", details: "", occurredAt: "" };

export function SecurityEventsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["security-events"],
    queryFn: async () => { const { data } = await api.get("/security-events"); return data.data as SecurityEvent[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/security-events", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-events"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Security event created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/security-events/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-events"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Security event updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/security-events/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["security-events"] }); setDeletingId(null); toast.success("Security event deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SecurityEvent) {
    setForm({ eventType: row.eventType, severity: row.severity, source: row.source ?? "", details: row.details ?? "", occurredAt: row.occurredAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SecurityEvent>[] = [
    { accessorKey: "eventType", header: "Event Type", cell: ({ row }) => <span className="text-sm font-medium">{row.original.eventType}</span> },
    { accessorKey: "severity", header: "Severity", cell: ({ row }) => <StatusBadge status={row.original.severity.replace("_", " ")} /> },
    { accessorKey: "source", header: "Source", cell: ({ row }) => <span className="text-sm">{row.original.source || "—"}</span> },
    { accessorKey: "occurredAt", header: "Occurred At", cell: ({ row }) => <span className="text-sm">{row.original.occurredAt ? new Date(row.original.occurredAt).toLocaleString() : "—"}</span> },
    { accessorKey: "details", header: "Details", cell: ({ row }) => <span className="text-sm">{row.original.details || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Security Events" subtitle="Review security events and investigate anomalies."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Event</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="security-events"
        title="All events"
        subtitle="Search, sort, and export events"
        columns={columns} data={events} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No security events" emptyDescription="Monitor and record security-related events."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Event</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Security Event" : "Create Security Event"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.eventType}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Event Type</label><input value={form.eventType} onChange={(e) => setForm((p) => ({ ...p, eventType: e.target.value }))} className="input" /></div>
          <div><label className="label">Severity</label><select value={form.severity} onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))} className="select"><option value="info">Info</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
          <div><label className="label">Source</label><input value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Occurred At</label><input type="datetime-local" value={form.occurredAt} onChange={(e) => setForm((p) => ({ ...p, occurredAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Details</label><textarea value={form.details} onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
