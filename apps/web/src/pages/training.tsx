import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface TrainingCourse { id: string; title: string; description: string; provider: string; duration: string; cost: string; category: string; status: string; isMandatory: boolean; }

export function TrainingPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<TrainingCourse>>({ title: "", description: "", provider: "", duration: "", cost: "0", category: "", isMandatory: false });

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["training-courses"],
    queryFn: async () => { const { data } = await api.get("/training-courses"); return data.data as TrainingCourse[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<TrainingCourse>) => api.post("/training-courses", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["training-courses"] }); setShowForm(false); toast.success("Training course created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<TrainingCourse> & { id: string }) => api.put(`/training-courses/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["training-courses"] }); setShowForm(false); toast.success("Course updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/training-courses/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["training-courses"] }); setDeletingId(null); toast.success("Course deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<TrainingCourse>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <span className="text-sm font-medium">{row.original.title}</span> },
    { accessorKey: "provider", header: "Provider", cell: ({ row }) => <span className="text-sm">{row.original.provider || "—"}</span> },
    { accessorKey: "duration", header: "Duration", cell: ({ row }) => <span className="text-sm">{row.original.duration || "—"}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm capitalize">{row.original.category || "—"}</span> },
    { accessorKey: "isMandatory", header: "Mandatory", cell: ({ row }) => <span className={`text-sm ${row.original.isMandatory ? "text-amber-600" : "text-gray-400"}`}>{row.original.isMandatory ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Training Courses" subtitle="Manage training courses and employee completion."
        actions={<button className="btn-primary" onClick={() => { setForm({ title: "", description: "", provider: "", duration: "", cost: "0", category: "", isMandatory: false }); setShowForm(true); }}>New Course</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="training"
        title="All courses"
        subtitle="Search, sort, and export courses"
        columns={columns} data={courses} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No training courses" emptyDescription="Create training and development courses."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ title: "", description: "", provider: "", duration: "", cost: "0", category: "", isMandatory: false }); setShowForm(true); }}>Create Course</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Course" : "New Training Course"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.title || createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Course Title</label><input value={form.title || ""} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="input" /></div>
          <div><label className="label">Provider</label><input value={form.provider || ""} onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))} className="input" /></div>
          <div><label className="label">Duration</label><input value={form.duration || ""} onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))} className="input" placeholder="e.g. 2 days" /></div>
          <div><label className="label">Cost (PGK)</label><input type="number" step="0.01" value={form.cost || "0"} onChange={(e) => setForm((p) => ({ ...p, cost: e.target.value }))} className="input" /></div>
          <div><label className="label">Category</label><select value={form.category || ""} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="select"><option value="">Select</option><option value="compliance">Compliance</option><option value="technical">Technical</option><option value="soft_skills">Soft Skills</option><option value="leadership">Leadership</option><option value="safety">Safety</option><option value="other">Other</option></select></div>
          <div><label className="label"><input type="checkbox" checked={form.isMandatory || false} onChange={(e) => setForm((p) => ({ ...p, isMandatory: e.target.checked }))} className="mr-2" />Mandatory</label></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description || ""} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
