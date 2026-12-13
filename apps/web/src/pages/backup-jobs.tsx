import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface BackupJob { id: string; backupType: string; schedule: string | null; status: string; lastBackupAt: string | null; location: string | null; }

const emptyForm = { backupType: "", schedule: "", status: "idle", lastBackupAt: "", location: "" };

export function BackupJobsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["backup-jobs"],
    queryFn: async () => { const { data } = await api.get("/backup-jobs"); return data.data as BackupJob[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/backup-jobs", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["backup-jobs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Job created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/backup-jobs/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["backup-jobs"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Job updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/backup-jobs/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["backup-jobs"] }); setDeletingId(null); toast.success("Job deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: BackupJob) {
    setForm({ backupType: row.backupType, schedule: row.schedule ?? "", status: row.status, lastBackupAt: row.lastBackupAt ?? "", location: row.location ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<BackupJob>[] = [
    { accessorKey: "backupType", header: "Type", cell: ({ row }) => <span className="text-sm font-medium capitalize">{row.original.backupType}</span> },
    { accessorKey: "schedule", header: "Schedule", cell: ({ row }) => <span className="text-sm font-mono">{row.original.schedule || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "lastBackupAt", header: "Last Backup", cell: ({ row }) => <span className="text-sm">{row.original.lastBackupAt ? new Date(row.original.lastBackupAt).toLocaleString() : "—"}</span> },
    { accessorKey: "location", header: "Location", cell: ({ row }) => <span className="text-sm">{row.original.location || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Backup Jobs" subtitle="Monitor backup jobs and restore points."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Job</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="backup-jobs"
        title="All jobs"
        subtitle="Search, sort, and export jobs"
        columns={columns} data={jobs} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No jobs" emptyDescription="Define backup schedules and destinations."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Job</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Job" : "Create Job"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.backupType}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Backup Type</label><input value={form.backupType} onChange={(e) => setForm((p) => ({ ...p, backupType: e.target.value }))} className="input" /></div>
          <div><label className="label">Location</label><input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="input" /></div>
          <div><label className="label">Schedule</label><input value={form.schedule} onChange={(e) => setForm((p) => ({ ...p, schedule: e.target.value }))} className="input" placeholder="0 0 * * *" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="idle">Idle</option><option value="running">Running</option><option value="completed">Completed</option><option value="failed">Failed</option></select></div>
          <div><label className="label">Last Backup</label><input type="datetime-local" value={form.lastBackupAt} onChange={(e) => setForm((p) => ({ ...p, lastBackupAt: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
