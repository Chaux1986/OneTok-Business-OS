import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";

interface BudgetLine {
  id: string;
  accountId: string;
  month: string;
  amount: string;
  accountCode: string;
  accountName: string;
}

interface Budget {
  id: string;
  name: string;
  fiscalYear: string;
  status: string;
  description?: string;
  lines: BudgetLine[];
}

interface Account {
  id: string;
  code: string;
  name: string;
}

const months = ["01","02","03","04","05","06","07","08","09","10","11","12"];
const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function BudgetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = id === "new";

  const [form, setForm] = useState({ name: "", fiscalYear: new Date().getFullYear().toString(), description: "" });
  const [lines, setLines] = useState<{ accountId: string; month: string; amount: string }[]>([]);
  const [editLines, setEditLines] = useState<{ accountId: string; month: string; amount: string }[]>([]);
  const [editing, setEditing] = useState(false);

  const { data: budget, isLoading } = useQuery({
    queryKey: ["budget", id],
    queryFn: async () => {
      const { data } = await api.get(`/budgets/${id}`);
      return data.data as Budget;
    },
    enabled: !isNew,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const { data } = await api.get("/accounts");
      return data.data as Account[];
    },
  });

  useEffect(() => {
    if (budget) {
      setEditLines(budget.lines.map(l => ({ accountId: l.accountId, month: l.month, amount: String(l.amount) })));
    }
  }, [budget]);

  const createMutation = useMutation({
    mutationFn: async (d: { name: string; fiscalYear: string; description?: string; lines: typeof lines }) => api.post("/budgets", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["budgets"] }); toast.success("Budget created"); navigate("/budgets"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: { name?: string; description?: string; status?: string; lines?: typeof lines }) => api.put(`/budgets/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["budgets"] }); queryClient.invalidateQueries({ queryKey: ["budget", id] }); toast.success("Budget updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (!isNew && isLoading) return <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>;
  if (!isNew && !budget) return <EmptyState title="Budget not found" />;

  const current = isNew ? { name: form.name, fiscalYear: form.fiscalYear, description: form.description, lines } : budget!;

  const handleAddLine = (target: "new" | "edit") => {
    if (accounts.length === 0) return;
    const line = { accountId: accounts[0].id, month: "01", amount: "0" };
    if (target === "new") setLines((prev) => [...prev, line]);
    else setEditLines((prev) => [...prev, line]);
  };

  const handleLineChange = (index: number, field: string, value: string, target: "new" | "edit") => {
    if (target === "new") {
      setLines((prev) => prev.map((l, i) => i === index ? { ...l, [field]: value } : l));
    } else {
      setEditLines((prev) => prev.map((l, i) => i === index ? { ...l, [field]: value } : l));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNew) createMutation.mutate({ name: form.name, fiscalYear: form.fiscalYear, description: form.description, lines });
  };

  const handleSaveLines = () => {
    updateMutation.mutate({ lines: editLines });
  };

  if (isNew) {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeaderV2 title="New Budget" subtitle="Create a new budget" />
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Name</label>
              <input className="input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Fiscal Year</label>
              <input className="input w-full" value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Description</label>
            <textarea className="input w-full" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>Budget Lines</span>
              <button type="button" className="text-sm text-[#D39A29] hover:underline" onClick={() => handleAddLine("new")}>+ Add Line</button>
            </div>
            {lines.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                      <th className="text-left px-2 py-1 text-xs font-medium">Account</th>
                      <th className="text-left px-2 py-1 text-xs font-medium">Month</th>
                      <th className="text-right px-2 py-1 text-xs font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={i}>
                        <td className="px-2 py-1">
                          <select className="input w-full" value={l.accountId} onChange={(e) => handleLineChange(i, "accountId", e.target.value, "new")}>
                            {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-1">
                          <select className="input" value={l.month} onChange={(e) => handleLineChange(i, "month", e.target.value, "new")}>
                            {months.map((m, mi) => <option key={m} value={m}>{monthNames[mi]}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-1">
                          <input className="input w-full text-right font-mono" type="number" step="0.0001" value={l.amount}
                            onChange={(e) => handleLineChange(i, "amount", e.target.value, "new")} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" className="btn-secondary" onClick={() => navigate("/budgets")}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={!form.name}>Create</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeaderV2 title={budget!.name} subtitle={`FY ${budget!.fiscalYear} · ${budget!.status}`} actions={
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => navigate("/budgets")}>Back</button>
          {!editing && budget!.status === "draft" && (
            <button className="btn-primary" onClick={() => setEditing(true)}>Edit Lines</button>
          )}
        </div>
      } />

      <div className="card">
        <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Budget Lines</h3>
          <div className="flex items-center gap-3">
            <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{budget!.lines.length} lines</span>
            {editing && (
              <div className="flex gap-2">
                <button className="btn-primary text-sm px-3 py-1" onClick={handleSaveLines} disabled={updateMutation.isPending}>Save</button>
                <button className="btn-secondary text-sm px-3 py-1" onClick={() => { setEditing(false); setEditLines(budget!.lines.map(l => ({ accountId: l.accountId, month: l.month, amount: String(l.amount) }))); }}>Cancel</button>
              </div>
            )}
          </div>
        </div>
        {editing ? (
          <div>
            <div className="px-6 py-2 border-b flex justify-end" style={{ borderColor: "var(--color-border)" }}>
              <button type="button" className="text-sm text-[#D39A29] hover:underline" onClick={() => handleAddLine("edit")}>+ Add Line</button>
            </div>
            {editLines.length === 0 ? (
              <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No lines — click "+ Add Line" to start</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Account</th>
                    <th className="text-left px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Month</th>
                    <th className="text-right px-4 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {editLines.map((l, i) => (
                    <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                      <td className="px-4 py-2">
                        <select className="input text-sm w-full" value={l.accountId} onChange={(e) => handleLineChange(i, "accountId", e.target.value, "edit")}>
                          {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <select className="input text-sm" value={l.month} onChange={(e) => handleLineChange(i, "month", e.target.value, "edit")}>
                          {months.map((m, mi) => <option key={m} value={m}>{monthNames[mi]}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input className="input text-sm w-full text-right font-mono" type="number" step="0.0001" value={l.amount}
                          onChange={(e) => handleLineChange(i, "amount", e.target.value, "edit")} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          budget!.lines.length === 0 ? (
            <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No lines</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Account</th>
                  <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Month</th>
                  <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {budget!.lines.map((l, i) => (
                  <tr key={l.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{l.accountCode} — {l.accountName}</td>
                    <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{monthNames[parseInt(l.month) - 1]}</td>
                    <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(Number(l.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
      </div>
    </div>
  );
}
