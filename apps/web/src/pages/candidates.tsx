import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Candidate { id: string; jobPostingId: string; firstName: string; lastName: string; email: string; phone: string; resumeUrl: string; status: string; source: string; rating: string; notes: string; appliedDate: string; }
interface JobPosting { id: string; title: string; }

export function CandidatesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Candidate>>({ jobPostingId: "", firstName: "", lastName: "", email: "", phone: "", source: "", notes: "", appliedDate: new Date().toISOString().split("T")[0] });

  const { data: candidates = [], isLoading } = useQuery({
    queryKey: ["candidates"],
    queryFn: async () => { const { data } = await api.get("/candidates"); return data.data as Candidate[]; },
  });

  const { data: jobPostings = [] } = useQuery({
    queryKey: ["job-postings"],
    queryFn: async () => { const { data } = await api.get("/job-postings"); return data.data as JobPosting[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<Candidate>) => api.post("/candidates", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["candidates"] }); setShowForm(false); toast.success("Candidate added"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<Candidate> & { id: string }) => api.put(`/candidates/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["candidates"] }); setShowForm(false); toast.success("Candidate updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/candidates/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["candidates"] }); setDeletingId(null); toast.success("Candidate removed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Candidate>[] = [
    { accessorKey: "firstName", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.firstName} {row.original.lastName}</span> },
    { accessorKey: "email", header: "Email", cell: ({ row }) => <span className="text-sm">{row.original.email}</span> },
    { accessorKey: "phone", header: "Phone", cell: ({ row }) => <span className="text-sm">{row.original.phone || "—"}</span> },
    { accessorKey: "source", header: "Source", cell: ({ row }) => <span className="text-sm capitalize">{row.original.source || "—"}</span> },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => <span className="text-sm">{row.original.rating || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Candidates" subtitle="Track candidates through the hiring pipeline."
        actions={<button className="btn-primary" onClick={() => { setForm({ jobPostingId: "", firstName: "", lastName: "", email: "", phone: "", source: "", notes: "", appliedDate: new Date().toISOString().split("T")[0] }); setShowForm(true); }}>Add Candidate</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="candidates"
        title="All candidates"
        subtitle="Search, sort, and export candidates"
        columns={columns} data={candidates} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No candidates" emptyDescription="Add candidates to your recruitment pipeline."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ jobPostingId: "", firstName: "", lastName: "", email: "", phone: "", source: "", notes: "", appliedDate: new Date().toISOString().split("T")[0] }); setShowForm(true); }}>Add Candidate</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Candidate" : "Add Candidate"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.firstName || !form.email || createMutation.isPending}>{form.id ? "Update" : "Add"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Job Posting</label>
            <select value={form.jobPostingId || ""} onChange={(e) => setForm((p) => ({ ...p, jobPostingId: e.target.value }))} className="select"><option value="">General application</option>
              {jobPostings.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
          </div>
          <div><label className="label">First Name</label><input value={form.firstName || ""} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} className="input" /></div>
          <div><label className="label">Last Name</label><input value={form.lastName || ""} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} className="input" /></div>
          <div><label className="label">Email</label><input type="email" value={form.email || ""} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="input" /></div>
          <div><label className="label">Phone</label><input value={form.phone || ""} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="input" /></div>
          <div><label className="label">Source</label><select value={form.source || ""} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))} className="select"><option value="">Select</option><option value="linkedin">LinkedIn</option><option value="seek">SEEK</option><option value="referral">Referral</option><option value="website">Website</option><option value="agency">Agency</option><option value="other">Other</option></select></div>
          <div><label className="label">Applied Date</label><input type="date" value={form.appliedDate || ""} onChange={(e) => setForm((p) => ({ ...p, appliedDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
