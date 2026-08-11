import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";

interface TemplateLine {
  accountId: string;
  description?: string;
  debit: string;
  credit: string;
}

interface RecurringTemplate {
  id: string;
  name: string;
  description?: string;
  type: string;
  frequency: string;
  interval: number;
  dayOfMonth?: number | null;
  dayOfWeek?: number | null;
  month?: number | null;
  startDate: string;
  endDate?: string;
  nextDate: string;
  lastDate?: string;
  status: string;
  reference?: string;
  lines: TemplateLine[];
}

interface Account {
  id: string;
  code: string;
  name: string;
}

const frequencies = ["daily", "weekly", "monthly", "quarterly", "yearly"];

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function RecurringTemplateDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = id === "new";

  const [form, setForm] = useState({
    name: "", description: "", type: "general",
    frequency: "monthly", interval: 1,
    dayOfMonth: "", dayOfWeek: "", month: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "", reference: "",
  });
  const [lines, setLines] = useState<TemplateLine[]>([]);

  const { data: template, isLoading } = useQuery({
    queryKey: ["recurring-template", id],
    queryFn: async () => {
      const { data } = await api.get(`/recurring-templates/${id}`);
      return data.data as RecurringTemplate;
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
    if (template && !isNew) {
      setForm({
        name: template.name,
        description: template.description ?? "",
        type: template.type,
        frequency: template.frequency,
        interval: template.interval,
        dayOfMonth: template.dayOfMonth?.toString() ?? "",
        dayOfWeek: template.dayOfWeek?.toString() ?? "",
        month: template.month?.toString() ?? "",
        startDate: template.startDate,
        endDate: template.endDate ?? "",
        reference: template.reference ?? "",
      });
      setLines(template.lines);
    }
  }, [template, isNew]);

  const createMutation = useMutation({
    mutationFn: async (d: any) => api.post("/recurring-templates", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-templates"] });
      toast.success("Template created");
      navigate("/recurring-templates");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: any) => api.put(`/recurring-templates/${id}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-templates"] });
      queryClient.invalidateQueries({ queryKey: ["recurring-template", id] });
      toast.success("Template updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (!isNew && isLoading) return <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>;
  if (!isNew && !template) return <EmptyState title="Template not found" />;

  const handleAddLine = () => {
    if (accounts.length === 0) return;
    setLines((prev) => [...prev, { accountId: accounts[0].id, debit: "0", credit: "0" }]);
  };

  const handleLineChange = (index: number, field: string, value: string) => {
    setLines((prev) => prev.map((l, i) => i === index ? { ...l, [field]: value } : l));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description || undefined,
      type: form.type,
      frequency: form.frequency,
      interval: Number(form.interval),
      dayOfMonth: form.dayOfMonth ? Number(form.dayOfMonth) : undefined,
      dayOfWeek: form.dayOfWeek ? Number(form.dayOfWeek) : undefined,
      month: form.month ? Number(form.month) : undefined,
      startDate: form.startDate,
      endDate: form.endDate || undefined,
      reference: form.reference || undefined,
      lines,
    };
    if (isNew) createMutation.mutate(payload);
    else updateMutation.mutate(payload);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeaderV2 title={isNew ? "New Recurring Template" : template!.name}
        subtitle={isNew ? "Create an automated journal entry schedule" : `${template!.frequency} · ${template!.status}`}
        actions={<button className="btn-secondary" onClick={() => navigate("/recurring-templates")}>Back</button>} />

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Name</label>
            <input className="input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Type</label>
            <select className="input w-full" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="general">General</option>
              <option value="adjusting">Adjusting</option>
              <option value="accrual">Accrual</option>
              <option value="depreciation">Depreciation</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Description</label>
          <textarea className="input w-full" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Frequency</label>
            <select className="input w-full" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
              {frequencies.map((f) => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Interval</label>
            <input className="input w-full" type="number" min="1" value={form.interval} onChange={(e) => setForm({ ...form, interval: Number(e.target.value) })} />
          </div>
          {form.frequency === "monthly" && (
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Day of Month</label>
              <input className="input w-full" type="number" min="1" max="31" value={form.dayOfMonth} onChange={(e) => setForm({ ...form, dayOfMonth: e.target.value })} />
            </div>
          )}
          {form.frequency === "yearly" && (
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Month</label>
              <input className="input w-full" type="number" min="1" max="12" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Start Date</label>
            <input className="input w-full" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>End Date</label>
            <input className="input w-full" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>Reference</label>
            <input className="input w-full" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>Journal Lines</span>
            <button type="button" className="text-sm text-[#D39A29] hover:underline" onClick={handleAddLine}>+ Add Line</button>
          </div>
          {lines.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <th className="text-left px-2 py-1 text-xs font-medium">Account</th>
                    <th className="text-left px-2 py-1 text-xs font-medium">Description</th>
                    <th className="text-right px-2 py-1 text-xs font-medium">Debit</th>
                    <th className="text-right px-2 py-1 text-xs font-medium">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td className="px-2 py-1">
                        <select className="input w-full" value={l.accountId} onChange={(e) => handleLineChange(i, "accountId", e.target.value)}>
                          {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-1">
                        <input className="input w-full" value={l.description ?? ""} onChange={(e) => handleLineChange(i, "description", e.target.value)} />
                      </td>
                      <td className="px-2 py-1">
                        <input className="input w-full text-right font-mono" type="number" step="0.0001" value={l.debit}
                          onChange={(e) => handleLineChange(i, "debit", e.target.value)} />
                      </td>
                      <td className="px-2 py-1">
                        <input className="input w-full text-right font-mono" type="number" step="0.0001" value={l.credit}
                          onChange={(e) => handleLineChange(i, "credit", e.target.value)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>No lines — click "+ Add Line" to add journal lines</p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" className="btn-secondary" onClick={() => navigate("/recurring-templates")}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={!form.name || lines.length < 2}>
            {isNew ? "Create" : "Update"}
          </button>
        </div>
      </form>
    </div>
  );
}
