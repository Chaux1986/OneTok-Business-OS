import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Campaign { id: string; name: string; type: string; status: string; startDate: string | null; endDate: string | null; budget: number | null; targetCount: number | null; description: string | null; }

const emptyForm = { name: "", type: "email", status: "draft", startDate: "", endDate: "", budget: "", targetCount: "", description: "" };

export function CampaignsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["campaigns"],
    queryFn: async () => { const { data } = await api.get("/campaigns"); return data.data as Campaign[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/campaigns", { ...d, budget: d.budget || undefined, targetCount: d.targetCount ? Number(d.targetCount) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["campaigns"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Campaign created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/campaigns/${editingId}`, { ...d, budget: d.budget || undefined, targetCount: d.targetCount ? Number(d.targetCount) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["campaigns"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Campaign updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/campaigns/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["campaigns"] }); setDeletingId(null); toast.success("Campaign deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Campaign) {
    setForm({ name: row.name, type: row.type, status: row.status, startDate: row.startDate ?? "", endDate: row.endDate ?? "", budget: row.budget ? String(row.budget) : "", targetCount: row.targetCount ? String(row.targetCount) : "", description: row.description ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Campaign>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "startDate", header: "Start Date", cell: ({ row }) => <span className="text-sm">{row.original.startDate || "—"}</span> },
    { accessorKey: "endDate", header: "End Date", cell: ({ row }) => <span className="text-sm">{row.original.endDate || "—"}</span> },
    { accessorKey: "budget", header: "Budget", cell: ({ row }) => <span className="text-sm">{row.original.budget ? `$${Number(row.original.budget).toLocaleString()}` : "—"}</span> },
    { accessorKey: "targetCount", header: "Target Count", cell: ({ row }) => <span className="text-sm">{row.original.targetCount || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Campaigns" subtitle="Plan and review marketing campaigns."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Campaign</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="campaigns"
        title="All campaigns"
        subtitle="Search, sort, and export campaigns"
        columns={columns} data={campaigns} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No campaigns" emptyDescription="Plan and track marketing campaigns."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Campaign</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Campaign" : "Create Campaign"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select"><option value="email">Email</option><option value="social">Social</option><option value="event">Event</option><option value="advertising">Advertising</option><option value="other">Other</option></select></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="draft">Draft</option><option value="active">Active</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
          <div><label className="label">Budget</label><input type="number" value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))} className="input" /></div>
          <div><label className="label">Target Count</label><input type="number" value={form.targetCount} onChange={(e) => setForm((p) => ({ ...p, targetCount: e.target.value }))} className="input" /></div>
          <div><label className="label">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" /></div>
          <div><label className="label">End Date</label><input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
