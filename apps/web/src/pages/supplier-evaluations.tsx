import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SupplierEvaluation {
  id: string; supplierId: string; evaluatedBy: string;
  evaluationDate: string; overallRating: string; status: string;
}

interface Supplier { id: string; code: string; name: string; }

export function SupplierEvaluationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    supplierId: "", evaluatedBy: "", notes: "",
    criteria: [{ criterionName: "", score: "5", maxScore: "5", comments: "" }] as { criterionName: string; score: string; maxScore: string; comments: string }[],
  });

  const { data: evaluations = [], isLoading } = useQuery({
    queryKey: ["supplier-evaluations"],
    queryFn: async () => { const { data } = await api.get("/supplier-evaluations"); return data.data as SupplierEvaluation[]; },
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data as Supplier[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/supplier-evaluations", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["supplier-evaluations"] }); setShowForm(false); toast.success("Evaluation created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/supplier-evaluations/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["supplier-evaluations"] }); setDeletingId(null); toast.success("Evaluation deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getSupplierName(id: string) { return suppliers.find((s) => s.id === id)?.name || "—"; }

  const columns: ColumnDef<SupplierEvaluation>[] = [
    { accessorKey: "supplierId", header: "Supplier", cell: ({ row }) => <span className="text-sm font-medium">{getSupplierName(row.original.supplierId)}</span> },
    { accessorKey: "overallRating", header: "Rating", cell: ({ row }) => <span className="text-sm font-mono font-medium">{row.original.overallRating} / 5</span> },
    { accessorKey: "evaluationDate", header: "Date", cell: ({ row }) => <span className="text-sm">{new Date(row.original.evaluationDate).toLocaleDateString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Supplier Evaluations" subtitle="Create, review, and manage evaluations."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Evaluation</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="supplier-evaluations"
        title="All evaluations"
        subtitle="Search, sort, and export evaluations"
        columns={columns} data={evaluations} isLoading={isLoading} searchable={true} pageSize={10}
        onRowClick={(row) => navigate(`/supplier-evaluations/${row.id}`)}
        emptyTitle="No evaluations" emptyDescription="Evaluate your suppliers to track performance."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Evaluation</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); }}
        title="Create Supplier Evaluation" size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); }}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.supplierId || createMutation.isPending}>Create</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Supplier</label>
            <select value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))} className="select">
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-3">
          <label className="label">Evaluation Criteria</label>
          {form.criteria.map((c, i) => (
            <div key={i} className="flex gap-2 items-start">
              <input placeholder="Criterion" value={c.criterionName} onChange={(e) => { const criteria = [...form.criteria]; criteria[i].criterionName = e.target.value; setForm((p) => ({ ...p, criteria })); }} className="input flex-1" />
              <input placeholder="Score" value={c.score} onChange={(e) => { const criteria = [...form.criteria]; criteria[i].score = e.target.value; setForm((p) => ({ ...p, criteria })); }} className="input w-16 text-right" />
              <span className="text-sm mt-2">/ {c.maxScore}</span>
            </div>
          ))}
          <button onClick={() => setForm((p) => ({ ...p, criteria: [...p.criteria, { criterionName: "", score: "5", maxScore: "5", comments: "" }] }))} className="text-sm text-brand-600 hover:text-brand-700 font-medium">+ Add Criterion</button>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
