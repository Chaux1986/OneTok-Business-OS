import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Deal { id: string; name: string; accountId: string; stage: string; amount: number; probability: number; expectedCloseDate: string | null; assignedTo: string | null; description: string | null; }
interface CrmAccount { id: string; name: string; }

const emptyForm = { name: "", accountId: "", stage: "new", amount: "", probability: "50", expectedCloseDate: "", assignedTo: "", description: "" };

export function DealsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ["deals"],
    queryFn: async () => { const { data } = await api.get("/deals"); return data.data as Deal[]; },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["crm-accounts"],
    queryFn: async () => { const { data } = await api.get("/crm-accounts"); return data.data as CrmAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/deals", { ...d, amount: d.amount || undefined, probability: d.probability ? Number(d.probability) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deals"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Deal created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/deals/${editingId}`, { ...d, amount: d.amount || undefined, probability: d.probability ? Number(d.probability) : undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deals"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Deal updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/deals/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["deals"] }); setDeletingId(null); toast.success("Deal deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Deal) {
    setForm({ name: row.name, accountId: row.accountId, stage: row.stage, amount: row.amount ? String(row.amount) : "", probability: row.probability ? String(row.probability) : "50", expectedCloseDate: row.expectedCloseDate ?? "", assignedTo: row.assignedTo ?? "", description: row.description ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Deal>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "accountId", header: "Account", cell: ({ row }) => <span className="text-sm">{accounts.find((a) => a.id === row.original.accountId)?.name || "—"}</span> },
    { accessorKey: "stage", header: "Stage", cell: ({ row }) => <span className="text-sm capitalize">{row.original.stage.replace("_", " ")}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm">{row.original.amount ? `$${Number(row.original.amount).toLocaleString()}` : "—"}</span> },
    { accessorKey: "probability", header: "Probability", cell: ({ row }) => <span className="text-sm">{row.original.probability}%</span> },
    { accessorKey: "expectedCloseDate", header: "Expected Close", cell: ({ row }) => <span className="text-sm">{row.original.expectedCloseDate || "—"}</span> },
    { accessorKey: "assignedTo", header: "Assigned To", cell: ({ row }) => <span className="text-sm">{row.original.assignedTo || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  const openStages = ["new", "qualified", "proposal", "negotiation"];
  const money = (n: number) => `PGK ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const openDeals = deals.filter((d) => openStages.includes(d.stage));
  const pipelineValue = openDeals.reduce((s, d) => s + Number(d.amount || 0), 0);
  const weightedValue = openDeals.reduce((s, d) => s + Number(d.amount || 0) * (Number(d.probability || 0) / 100), 0);
  const wonValue = deals.filter((d) => d.stage === "won").reduce((s, d) => s + Number(d.amount || 0), 0);

  return (
    <div className="page-container">
      <PageHeaderV2 title="Deals" subtitle="Track pipeline, weighted value, and closed revenue."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Deal</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Open pipeline", value: money(pipelineValue), note: `${openDeals.length} open deals`, tone: "text-slate-900 dark:text-slate-100" },
          { label: "Weighted pipeline", value: money(weightedValue), note: "Probability adjusted", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Won revenue", value: money(wonValue), note: "Closed won deals", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Total deals", value: String(deals.length), note: "Across all stages", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable columns={columns} data={deals} isLoading={isLoading} searchable={true} pageSize={10}
        exportable={true}
        exportFilename="deals"
        title="All deals"
        subtitle="Search and manage sales opportunities"
        emptyTitle="No deals" emptyDescription="Track sales opportunities in your pipeline."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Deal</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Deal" : "Create Deal"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.accountId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Account</label>
            <select value={form.accountId} onChange={(e) => setForm((p) => ({ ...p, accountId: e.target.value }))} className="select"><option value="">Select account</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div><label className="label">Stage</label><select value={form.stage} onChange={(e) => setForm((p) => ({ ...p, stage: e.target.value }))} className="select"><option value="new">New</option><option value="qualified">Qualified</option><option value="proposal">Proposal</option><option value="negotiation">Negotiation</option><option value="won">Won</option><option value="lost">Lost</option></select></div>
          <div><label className="label">Amount</label><input type="number" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          <div><label className="label">Probability (%)</label><input type="number" min={0} max={100} value={form.probability} onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))} className="input" /></div>
          <div><label className="label">Expected Close Date</label><input type="date" value={form.expectedCloseDate} onChange={(e) => setForm((p) => ({ ...p, expectedCloseDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Assigned To</label><input value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
