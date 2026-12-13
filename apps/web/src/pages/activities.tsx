import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

interface Activity {
  id: string; leadId: string | null; contactId: string | null;
  type: string; subject: string; description: string | null;
  dueDate: string | null; completed: boolean; createdAt: string;
}

interface Contact { id: string; firstName: string; lastName: string; }
interface Lead { id: string; title: string; }

const ACTIVITY_TYPES = ["call", "email", "meeting", "task", "note"];

export function ActivitiesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ type: "call", subject: "", description: "", dueDate: "", leadId: "", contactId: "" });

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["activities"],
    queryFn: async () => { const { data } = await api.get("/activities"); return data.data as Activity[]; },
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["contacts"],
    queryFn: async () => { const { data } = await api.get("/contacts"); return data.data as Contact[]; },
  });

  const { data: leads = [] } = useQuery({
    queryKey: ["leads"],
    queryFn: async () => { const { data } = await api.get("/leads"); return data.data as Lead[]; },
  });

  const contactMap = new Map(contacts.map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
  const leadMap = new Map(leads.map((l) => [l.id, l.title]));

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => {
      const payload: Record<string, unknown> = { ...d };
      if (!payload.leadId) payload.leadId = null;
      if (!payload.contactId) payload.contactId = null;
      if (!payload.dueDate) payload.dueDate = null;
      return api.post("/activities", payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["activities"] }); setShowForm(false); setEditingId(null); setForm({ type: "call", subject: "", description: "", dueDate: "", leadId: "", contactId: "" }); toast.success("Activity created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, d }: { id: string; d: Record<string, unknown> }) => api.put(`/activities/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["activities"] }); toast.success("Activity updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function toggleComplete(row: Activity) {
    updateMutation.mutate({ id: row.id, d: { completed: !row.completed } });
  }

  function handleEdit(row: Activity) {
    setForm({ type: row.type, subject: row.subject, description: row.description ?? "", dueDate: row.dueDate ?? "", leadId: row.leadId ?? "", contactId: row.contactId ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  function handleSave() {
    if (editingId) updateMutation.mutate({ id: editingId, d: form });
    else createMutation.mutate(form);
  }

  const columns: ColumnDef<Activity>[] = [
    {
      id: "completed",
      header: "",
      cell: ({ row }) => (
        <input type="checkbox" checked={row.original.completed} onChange={() => toggleComplete(row.original)} className="rounded" />
      ),
    },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColors[row.original.type] || "bg-gray-100 text-gray-600"}`}>{row.original.type}</span> },
    { accessorKey: "subject", header: "Subject", cell: ({ row }) => <span className={`text-sm font-medium ${row.original.completed ? "line-through" : ""}`} style={{ color: "var(--color-text)" }}>{row.original.subject}</span> },
    {
      id: "related",
      header: "Related To",
      cell: ({ row }) => {
        const contactName = row.original.contactId ? contactMap.get(row.original.contactId) : null;
        const leadTitle = row.original.leadId ? leadMap.get(row.original.leadId) : null;
        return <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{contactName || leadTitle || "—"}</span>;
      },
    },
    { accessorKey: "dueDate", header: "Due", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.dueDate || "—"}</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <button className="btn-ghost text-xs" onClick={() => handleEdit(row.original)}>Edit</button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Activities" subtitle="Review recent activity across the workspace."
        actions={<button className="btn-primary" onClick={() => { setEditingId(null); setForm({ type: "call", subject: "", description: "", dueDate: "", leadId: "", contactId: "" }); setShowForm(true); }}>New Activity</button>} />

      <AdvancedDataTable
        exportable={true}
        exportFilename="activities"
        title="All activities"
        subtitle="Search, sort, and export activities"
        columns={columns}
        data={activities}
        isLoading={isLoading}
        searchable={true}
        pageSize={15}
        emptyTitle="No activities yet"
        emptyDescription="Activities will appear here once created."
        emptyAction={<button className="btn-primary" onClick={() => { setEditingId(null); setForm({ type: "call", subject: "", description: "", dueDate: "", leadId: "", contactId: "" }); setShowForm(true); }}>New Activity</button>}
      />

      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={editingId ? "Edit Activity" : "New Activity"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={!form.subject || !form.type || createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingId ? "Update" : "Create"}
            </button>
          </>
        }>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Due Date (optional)</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Subject</label>
            <input value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className="input" placeholder="Activity subject" required />
          </div>
          <div className="col-span-2">
            <label className="label">Description (optional)</label>
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={3} />
          </div>
          <div>
            <label className="label">Contact (optional)</label>
            <select value={form.contactId} onChange={(e) => setForm((p) => ({ ...p, contactId: e.target.value }))} className="select">
              <option value="">No contact</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Lead (optional)</label>
            <select value={form.leadId} onChange={(e) => setForm((p) => ({ ...p, leadId: e.target.value }))} className="select">
              <option value="">No lead</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </div>
        </div>
      </ModalV2>
    </div>
  );
}

const typeColors: Record<string, string> = {
  call: "bg-blue-100 text-blue-700",
  email: "bg-purple-100 text-purple-700",
  meeting: "bg-amber-100 text-amber-700",
  task: "bg-green-100 text-green-700",
  note: "bg-gray-100 text-gray-600",
};
