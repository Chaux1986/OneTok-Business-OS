import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface PerformanceReview { id: string; employeeId: string; reviewerId: string; reviewPeriod: string; reviewYear: string; rating: number; strengths: string; areasForImprovement: string; goals: string; comments: string; status: string; reviewDate: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function PerformanceReviewsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<PerformanceReview>>({ employeeId: "", reviewerId: "", reviewPeriod: "annual", reviewYear: new Date().getFullYear().toString(), rating: 5, strengths: "", areasForImprovement: "", goals: "", comments: "", reviewDate: "" });

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["performance-reviews"],
    queryFn: async () => { const { data } = await api.get("/performance-reviews"); return data.data as PerformanceReview[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<PerformanceReview>) => api.post("/performance-reviews", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["performance-reviews"] }); setShowForm(false); toast.success("Review created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<PerformanceReview> & { id: string }) => api.put(`/performance-reviews/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["performance-reviews"] }); setShowForm(false); toast.success("Review updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/performance-reviews/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["performance-reviews"] }); setDeletingId(null); toast.success("Review deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<PerformanceReview>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "reviewPeriod", header: "Period", cell: ({ row }) => <span className="text-sm capitalize">{row.original.reviewPeriod} {row.original.reviewYear}</span> },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => <span className="text-sm font-mono">{row.original.rating ? `${row.original.rating}/10` : "—"}</span> },
    { accessorKey: "reviewDate", header: "Review Date", cell: ({ row }) => <span className="text-sm">{row.original.reviewDate || "—"}</span> },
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
      <PageHeaderV2 title="Performance Reviews" subtitle="Manage performance review cycles and outcomes."
        actions={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", reviewerId: "", reviewPeriod: "annual", reviewYear: new Date().getFullYear().toString(), rating: 5, strengths: "", areasForImprovement: "", goals: "", comments: "", reviewDate: "" }); setShowForm(true); }}>New Review</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="performance-reviews"
        title="All reviews"
        subtitle="Search, sort, and export reviews"
        columns={columns} data={reviews} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No performance reviews" emptyDescription="Create employee performance reviews."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ employeeId: "", reviewerId: "", reviewPeriod: "annual", reviewYear: new Date().getFullYear().toString(), rating: 5, strengths: "", areasForImprovement: "", goals: "", comments: "", reviewDate: "" }); setShowForm(true); }}>Create Review</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Review" : "New Performance Review"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={!form.employeeId || createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId || ""} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Reviewer</label>
            <select value={form.reviewerId || ""} onChange={(e) => setForm((p) => ({ ...p, reviewerId: e.target.value }))} className="select">
              <option value="">Select reviewer</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Period</label><select value={form.reviewPeriod || "annual"} onChange={(e) => setForm((p) => ({ ...p, reviewPeriod: e.target.value }))} className="select"><option value="annual">Annual</option><option value="semi_annual">Semi-Annual</option><option value="quarterly">Quarterly</option><option value="monthly">Monthly</option><option value="probation">Probation</option></select></div>
          <div><label className="label">Year</label><input type="number" value={form.reviewYear} onChange={(e) => setForm((p) => ({ ...p, reviewYear: e.target.value }))} className="input" /></div>
          <div><label className="label">Rating (1-10)</label><input type="number" min="1" max="10" value={form.rating || 5} onChange={(e) => setForm((p) => ({ ...p, rating: parseInt(e.target.value) }))} className="input" /></div>
          <div><label className="label">Review Date</label><input type="date" value={form.reviewDate || ""} onChange={(e) => setForm((p) => ({ ...p, reviewDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Strengths</label><textarea value={form.strengths || ""} onChange={(e) => setForm((p) => ({ ...p, strengths: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Areas for Improvement</label><textarea value={form.areasForImprovement || ""} onChange={(e) => setForm((p) => ({ ...p, areasForImprovement: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Goals</label><textarea value={form.goals || ""} onChange={(e) => setForm((p) => ({ ...p, goals: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Comments</label><textarea value={form.comments || ""} onChange={(e) => setForm((p) => ({ ...p, comments: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
