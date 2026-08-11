import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface BankRule {
  id: string; name: string; conditionField: string;
  conditionOperator: string; conditionValue: string;
  actionType: string; actionValue: string | null;
  enabled: boolean; priority: number;
}

export function BankRulesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", conditionField: "description", conditionOperator: "contains", conditionValue: "", actionType: "categorize", actionValue: "", priority: 0 });

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["bank-rules"],
    queryFn: async () => { const { data } = await api.get("/bank-rules"); return data.data as BankRule[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bank-rules", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-rules"] }); setShowForm(false); toast.success("Rule created"); setForm({ name: "", conditionField: "description", conditionOperator: "contains", conditionValue: "", actionType: "categorize", actionValue: "", priority: 0 }); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/bank-rules/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-rules"] }); setShowForm(false); setEditingId(null); toast.success("Rule updated"); setForm({ name: "", conditionField: "description", conditionOperator: "contains", conditionValue: "", actionType: "categorize", actionValue: "", priority: 0 }); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bank-rules/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-rules"] }); setDeletingId(null); toast.success("Rule deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: BankRule) {
    setForm({ name: row.name, conditionField: row.conditionField, conditionOperator: row.conditionOperator, conditionValue: row.conditionValue, actionType: row.actionType, actionValue: row.actionValue || "", priority: row.priority });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<BankRule>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "conditionField", header: "Field" },
    { accessorKey: "conditionOperator", header: "Operator" },
    { accessorKey: "conditionValue", header: "Value" },
    { accessorKey: "actionType", header: "Action" },
    { accessorKey: "actionValue", header: "Action Value" },
    { accessorKey: "enabled", header: "Enabled", cell: ({ row }) => <StatusBadge status={row.original.enabled ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-brand-600 hover:underline" onClick={() => handleEdit(row.original)}>Edit</button><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Bank Rules" subtitle="Define rules for auto-matching transactions"
        actions={<button className="btn-primary text-xs" onClick={() => { setEditingId(null); setForm({ name: "", conditionField: "description", conditionOperator: "contains", conditionValue: "", actionType: "categorize", actionValue: "", priority: 0 }); setShowForm(true); }}>Add Rule</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={rules} isLoading={isLoading} searchable pageSize={10} emptyTitle="No rules" emptyDescription="Create rules to auto-match bank transactions." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={editingId ? "Edit Rule" : "Add Rule"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => (editingId ? updateMutation : createMutation).mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Rule Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Condition Field</label><select value={form.conditionField} onChange={(e) => setForm((p) => ({ ...p, conditionField: e.target.value }))} className="input"><option value="description">Description</option><option value="reference">Reference</option><option value="payee">Payee</option><option value="amount">Amount</option></select></div>
          <div><label className="label">Operator</label><select value={form.conditionOperator} onChange={(e) => setForm((p) => ({ ...p, conditionOperator: e.target.value }))} className="input"><option value="equals">Equals</option><option value="contains">Contains</option><option value="starts_with">Starts With</option><option value="ends_with">Ends With</option></select></div>
          <div className="col-span-2"><label className="label">Condition Value</label><input value={form.conditionValue} onChange={(e) => setForm((p) => ({ ...p, conditionValue: e.target.value }))} className="input" /></div>
          <div><label className="label">Action Type</label><select value={form.actionType} onChange={(e) => setForm((p) => ({ ...p, actionType: e.target.value }))} className="input"><option value="categorize">Categorize</option><option value="set_payee">Set Payee</option><option value="set_reference">Set Reference</option><option value="flag">Flag</option></select></div>
          <div><label className="label">Action Value</label><input value={form.actionValue} onChange={(e) => setForm((p) => ({ ...p, actionValue: e.target.value }))} className="input" /></div>
          <div><label className="label">Priority</label><input type="number" value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: Number(e.target.value) }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} onClose={() => setDeletingId(null)} title="Delete Rule" message="Are you sure?" onConfirm={() => { if (deletingId) deleteMutation.mutate(deletingId); }} />
    </div>
  );
}
