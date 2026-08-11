import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

interface RecurringTemplate {
  id: string;
  name: string;
  description?: string;
  type: string;
  frequency: string;
  interval: number;
  startDate: string;
  endDate?: string;
  nextDate: string;
  lastDate?: string;
  status: string;
  reference?: string;
  lines: { accountId: string; description?: string; debit: string; credit: string }[];
}

const frequencyLabels: Record<string, string> = {
  daily: "Daily", weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly",
};

const statusBadge = (status: string) => {
  const colors: Record<string, string> = { active: "bg-green-100 text-green-700", paused: "bg-yellow-100 text-yellow-700", completed: "bg-gray-100 text-gray-700" };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${colors[status] ?? "bg-gray-100 text-gray-700"}`}>{status}</span>;
};

export function RecurringTemplatesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["recurring-templates"],
    queryFn: async () => {
      const { data } = await api.get("/recurring-templates");
      return data.data as RecurringTemplate[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/recurring-templates/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["recurring-templates"] }); toast.success("Template deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const processMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/recurring-templates/process");
      return data.data;
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ["recurring-templates"] });
      toast.success(`Processed ${result.length} template(s)`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Recurring Templates" subtitle="Automated journal entries on a schedule" actions={
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => processMutation.mutate()} disabled={processMutation.isPending}>Process Due</button>
          <button className="btn-primary" onClick={() => navigate("/recurring-templates/new")}>New Template</button>
        </div>
      } />

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : templates.length === 0 ? (
        <EmptyState title="No recurring templates" />
      ) : (
        <div className="card">
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Name</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Frequency</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Next Date</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Last Date</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Status</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => (
                <tr key={t.id} className="border-b cursor-pointer hover:opacity-80" style={{ borderColor: "var(--color-border)" }}
                  onClick={() => navigate(`/recurring-templates/${t.id}`)}>
                  <td className="px-6 py-3 text-sm font-medium" style={{ color: "var(--color-text)" }}>{t.name}</td>
                  <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>
                    {frequencyLabels[t.frequency] ?? t.frequency} {t.interval > 1 ? `(${t.interval})` : ""}
                  </td>
                  <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{t.nextDate}</td>
                  <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text-muted)" }}>{t.lastDate ?? "—"}</td>
                  <td className="px-6 py-3">{statusBadge(t.status)}</td>
                  <td className="px-6 py-3 text-right">
                    <button className="text-xs text-red-600 hover:underline" onClick={(e) => { e.stopPropagation(); if (confirm("Delete this template?")) deleteMutation.mutate(t.id); }}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
