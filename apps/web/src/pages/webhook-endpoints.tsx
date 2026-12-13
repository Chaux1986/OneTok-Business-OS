import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface WebhookEndpoint { id: string; name: string; url: string; events: string | null; isActive: boolean; }

const emptyForm = { name: "", url: "", events: "", isActive: true };

export function WebhookEndpointsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: endpoints = [], isLoading } = useQuery({
    queryKey: ["webhook-endpoints"],
    queryFn: async () => { const { data } = await api.get("/webhook-endpoints"); return data.data as WebhookEndpoint[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/webhook-endpoints", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Webhook endpoint created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/webhook-endpoints/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Webhook endpoint updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/webhook-endpoints/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["webhook-endpoints"] }); setDeletingId(null); toast.success("Webhook endpoint deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: WebhookEndpoint) {
    setForm({ name: row.name, url: row.url, events: row.events ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<WebhookEndpoint>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "url", header: "URL", cell: ({ row }) => <span className="text-sm font-mono break-all">{row.original.url}</span> },
    { accessorKey: "events", header: "Events", cell: ({ row }) => <span className="text-sm">{row.original.events || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Webhook Endpoints" subtitle="Manage webhook endpoints and delivery targets."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Endpoint</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="webhook-endpoints"
        title="All endpoints"
        subtitle="Search, sort, and export endpoints"
        columns={columns} data={endpoints} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No endpoints" emptyDescription="Receive events from external systems."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Endpoint</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Webhook Endpoint" : "Create Webhook Endpoint"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.url}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">URL</label><input value={form.url} onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))} className="input" placeholder="https://..." /></div>
          <div className="col-span-2"><label className="label">Events</label><textarea value={form.events} onChange={(e) => setForm((p) => ({ ...p, events: e.target.value }))} className="input" rows={2} placeholder="e.g. order.created, payment.received" /></div>
          <div className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" /><label htmlFor="isActive" className="text-sm">Active</label></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this webhook endpoint?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
