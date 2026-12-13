import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface JobPosting { id: string; title: string; department: string; location: string; employmentType: string; description: string; requirements: string; salaryRange: string; status: string; closingDate: string; }

export function JobPostingsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<JobPosting>>({ title: "", department: "", location: "", employmentType: "full_time", description: "", requirements: "", salaryRange: "", closingDate: "" });

  const { data: postings = [], isLoading } = useQuery({
    queryKey: ["job-postings"],
    queryFn: async () => { const { data } = await api.get("/job-postings"); return data.data as JobPosting[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<JobPosting>) => api.post("/job-postings", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["job-postings"] }); setShowForm(false); toast.success("Job posting created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<JobPosting> & { id: string }) => api.put(`/job-postings/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["job-postings"] }); setShowForm(false); toast.success("Job posting updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/job-postings/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["job-postings"] }); setDeletingId(null); toast.success("Job posting deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<JobPosting>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "department", header: "Department", cell: ({ row }) => <span className="text-sm">{row.original.department || "—"}</span> },
    { accessorKey: "employmentType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.employmentType?.replace("_", " ") || "—"}</span> },
    { accessorKey: "salaryRange", header: "Salary Range", cell: ({ row }) => <span className="text-sm">{row.original.salaryRange || "—"}</span> },
    { accessorKey: "closingDate", header: "Closing", cell: ({ row }) => <span className="text-sm">{row.original.closingDate || "—"}</span> },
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
      <PageHeaderV2 title="Job Postings" subtitle="Manage open roles and job postings."
        actions={<button className="btn-primary" onClick={() => { setForm({ title: "", department: "", location: "", employmentType: "full_time", description: "", requirements: "", salaryRange: "", closingDate: "" }); setShowForm(true); }}>New Job Posting</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="job-postings"
        title="All postings"
        subtitle="Search, sort, and export postings"
        columns={columns} data={postings} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No job postings" emptyDescription="Create job postings to start recruiting."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ title: "", department: "", location: "", employmentType: "full_time", description: "", requirements: "", salaryRange: "", closingDate: "" }); setShowForm(true); }}>Create Posting</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Job Posting" : "New Job Posting"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.title || createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Job Title</label><input value={form.title || ""} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Department</label><input value={form.department || ""} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="input" /></div>
          <div><label className="label">Location</label><input value={form.location || ""} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="input" /></div>
          <div><label className="label">Employment Type</label><select value={form.employmentType || "full_time"} onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))} className="select">
            <option value="full_time">Full Time</option><option value="part_time">Part Time</option><option value="contract">Contract</option><option value="casual">Casual</option><option value="internship">Internship</option>
          </select></div>
          <div><label className="label">Salary Range</label><input value={form.salaryRange || ""} onChange={(e) => setForm((p) => ({ ...p, salaryRange: e.target.value }))} className="input" placeholder="e.g. PGK 30,000 - 45,000" /></div>
          <div><label className="label">Closing Date</label><input type="date" value={form.closingDate || ""} onChange={(e) => setForm((p) => ({ ...p, closingDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description || ""} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={3} /></div>
          <div className="col-span-2"><label className="label">Requirements</label><textarea value={form.requirements || ""} onChange={(e) => setForm((p) => ({ ...p, requirements: e.target.value }))} className="input" rows={3} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
