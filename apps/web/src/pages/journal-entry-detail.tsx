import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { sumDecimal } from "../lib/money.js";

interface JournalLine {
  id: string; accountId: string; debit: string; credit: string;
  description?: string | null;
}

interface JournalEntry {
  id: string; number: string; date: string; type: string;
  status: string; description?: string | null; reference?: string | null;
  periodId?: string | null; lines: JournalLine[];
  createdAt: string; postedAt?: string | null; voidedAt?: string | null;
  voidReason?: string | null;
}

interface Account {
  id: string; code: string; name: string;
}

const fmt = (n: string) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });

const statusColors: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-700",
  posted: "bg-green-100 text-green-700",
  voided: "bg-red-100 text-red-700",
};

export function JournalEntryDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data: entry, isLoading } = useQuery({
    queryKey: ["journal-entry", id],
    queryFn: async () => { const { data } = await api.get(`/journal-entries/${id}`); return data.data as JournalEntry; },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => { const { data } = await api.get("/accounts"); return data.data as Account[]; },
    enabled: !!id,
  });

  const accountMap = new Map(accounts.map((a) => [a.id, a]));

  const postMutation = useMutation({
    mutationFn: async () => api.post(`/journal-entries/${id}/post`, {}),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["journal-entry", id] }); toast.success("Journal entry posted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const voidMutation = useMutation({
    mutationFn: async () => api.post(`/journal-entries/${id}/void`, { reason: "Voided from detail page" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["journal-entry", id] }); toast.success("Journal entry voided"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <div className="page-container"><div className="animate-pulse space-y-4"><div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} /></div></div>;
  if (!entry) return <div className="page-container"><div className="text-center py-12"><h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Journal entry not found</h2></div></div>;

  const totalDebit = sumDecimal(entry.lines.map((l) => l.debit));
  const totalCredit = sumDecimal(entry.lines.map((l) => l.credit));
  const balanced = totalDebit === totalCredit;

  return (
    <div className="page-container">
      <PageHeaderV2 title={`${entry.number}`} subtitle={`${entry.type} · ${entry.date} · ${entry.status}`}
        actions={
          <div className="flex gap-2">
            {entry.status === "draft" && <button className="btn-primary" onClick={() => postMutation.mutate()} disabled={postMutation.isPending}>{postMutation.isPending ? "Posting..." : "Post"}</button>}
            {entry.status === "posted" && <button className="btn-danger" onClick={() => voidMutation.mutate()} disabled={voidMutation.isPending}>{voidMutation.isPending ? "Voiding..." : "Void"}</button>}
          </div>
        } />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Status</p>
          <p className="mt-1"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${statusColors[entry.status] ?? ""}`}>{entry.status}</span></p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Date</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{entry.date}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Type</p>
          <p className="text-lg font-bold mt-1 capitalize" style={{ color: "var(--color-text)" }}>{entry.type}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Balanced</p>
          <p className="mt-1"><span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${balanced ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{balanced ? "Yes" : "No"}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Number</span><span className="font-mono" style={{ color: "var(--color-text)" }}>{entry.number}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Date</span><span style={{ color: "var(--color-text)" }}>{entry.date}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Type</span><span className="capitalize" style={{ color: "var(--color-text)" }}>{entry.type}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Reference</span><span style={{ color: "var(--color-text)" }}>{entry.reference ?? "—"}</span></div>
          </div>
          {entry.description && <p className="text-sm pt-2" style={{ color: "var(--color-text-secondary)" }}>{entry.description}</p>}
        </div>

        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Audit</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Created</span><span style={{ color: "var(--color-text)" }}>{new Date(entry.createdAt).toLocaleString()}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Posted</span><span style={{ color: "var(--color-text)" }}>{entry.postedAt ? new Date(entry.postedAt).toLocaleString() : "—"}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Voided</span><span style={{ color: "var(--color-text)" }}>{entry.voidedAt ? new Date(entry.voidedAt).toLocaleString() : "—"}</span></div>
            {entry.voidReason && <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Void Reason</span><span style={{ color: "var(--color-text)" }}>{entry.voidReason}</span></div>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Journal Lines ({entry.lines.length})</h3>
        </div>
        {entry.lines.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No lines</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Account</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Description</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Debit</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Credit</th>
              </tr>
            </thead>
            <tbody>
              {entry.lines.map((l) => {
                const acct = accountMap.get(l.accountId);
                return (
                  <tr key={l.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{acct ? `${acct.code} — ${acct.name}` : l.accountId}</td>
                    <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text-secondary)" }}>{l.description ?? "—"}</td>
                    <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{Number(l.debit) > 0 ? fmt(l.debit) : "—"}</td>
                    <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{Number(l.credit) > 0 ? fmt(l.credit) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t font-semibold" style={{ borderColor: "var(--color-border)" }}>
                <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}></td>
                <td className="px-6 py-3 text-sm text-right" style={{ color: "var(--color-text-muted)" }}>Totals</td>
                <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(String(totalDebit))}</td>
                <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(String(totalCredit))}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
