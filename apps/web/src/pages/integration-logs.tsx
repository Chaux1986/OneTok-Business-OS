import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface IntegrationLog { id: string; integrationId: string; direction: string; status: string; message: string | null; ranAt: string; }

const emptyForm = { integrationId: "", direction: "inbound", status: "success", message: "", ranAt: "" };

export function IntegrationLogsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["integration-logs"],
    queryFn: async () => { const { data } = await api.get("/integration-logs"); return data.data as IntegrationLog[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/integration-logs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/integration-logs/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-logs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Log updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/integration-logs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-logs"] }); setDeletingId(null); toast.success("Log deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: IntegrationLog) {
    setForm({ integrationId: row.integrationId ?? "", direction: row.direction, status: row.status, message: row.message ?? "", ranAt: row.ranAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<IntegrationLog>[] = [
    { accessorKey: "integrationId", header: "Integration", cell: ({ row }) => <span className="text-sm font-medium">{row.original.integrationId || "—"}</span> },
    { accessorKey: "direction", header: "Direction", cell: ({ row }) => <StatusBadge status={row.original.direction} /> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "message", header: "Message", cell: ({ row }) => <span className="text-sm">{row.original.message || "—"}</span> },
    { accessorKey: "ranAt", header: "Ran At", cell: ({ row }) => <span className="text-sm">{row.original.ranAt ? new Date(row.original.ranAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Integration Logs" subtitle="Inspect integration activity and troubleshoot failures."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Log</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="integration-logs"
        title="All logs"
        subtitle="Search, sort, and export logs"
        columns={columns} data={logs} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No logs" emptyDescription="Track runs of your integrations."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Log</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Log" : "Create Log"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.integrationId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Integration ID</label><input value={form.integrationId} onChange={(e) => setForm((p) => ({ ...p, integrationId: e.target.value }))} className="input" /></div>
          <div><label className="label">Direction</label><select value={form.direction} onChange={(e) => setForm((p) => ({ ...p, direction: e.target.value }))} className="select"><option value="inbound">Inbound</option><option value="outbound">Outbound</option></select></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="success">Success</option><option value="failed">Failed</option></select></div>
          <div><label className="label">Ran At</label><input type="datetime-local" value={form.ranAt} onChange={(e) => setForm((p) => ({ ...p, ranAt: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Message</label><textarea value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this log?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
