import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, ModalV2 } from "../components/index.js";

interface PayRun { id: string; name: string; status: string; payDate: string; }

export function PayrollJournalPage() {
  const queryClient = useQueryClient();
  const [postingId, setPostingId] = useState<string | null>(null);
  const [journalDate, setJournalDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");

  const { data: payRuns = [], isLoading } = useQuery({
    queryKey: ["pay-runs"],
    queryFn: async () => { const { data } = await api.get("/pay-runs"); return data.data as PayRun[]; },
  });

  const postMutation = useMutation({
    mutationFn: async ({ payRunId, journalDate: date, description: desc }: { payRunId: string; journalDate: string; description?: string }) =>
      api.post("/payroll-journal/post", { payRunId, journalDate: date, description: desc }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-runs"] }); setPostingId(null); toast.success("Journal posted to GL"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const processedRuns = payRuns.filter((pr) => pr.status === "processed");
  const postedRuns = payRuns.filter((pr) => pr.status === "posted");

  function Card({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
    return (
      <div className="rounded-xl border p-5" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
        <div className="mb-4"><h3 className="text-base font-semibold">{title}</h3><p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{subtitle}</p></div>
        {children}
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeaderV2 title="Payroll Journal Posting" subtitle="Post payroll journals to the General Ledger" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Ready to Post" subtitle={`${processedRuns.length} processed pay runs`}>
          {isLoading ? <p className="text-sm text-gray-500">Loading...</p> : processedRuns.length === 0 ? (
            <p className="text-sm text-gray-500">No processed pay runs available. Process a pay run first.</p>
          ) : (
            <div className="space-y-3">
              {processedRuns.map((pr) => (
                <div key={pr.id} className="flex items-center justify-between p-3 rounded-lg border" style={{ borderColor: "var(--color-border)" }}>
                  <div>
                    <p className="text-sm font-medium">{pr.name}</p>
                    <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Pay date: {pr.payDate}</p>
                  </div>
                  <button onClick={() => { setPostingId(pr.id); setJournalDate(pr.payDate); }} className="btn-primary text-xs">Post to GL</button>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Posted to GL" subtitle={`${postedRuns.length} pay runs posted`}>
          {postedRuns.length === 0 ? (
            <p className="text-sm text-gray-500">No pay runs have been posted to the general ledger yet.</p>
          ) : (
            <div className="space-y-2">
              {postedRuns.map((pr) => (
                <div key={pr.id} className="flex items-center justify-between p-3 rounded-lg border" style={{ borderColor: "var(--color-border)" }}>
                  <div>
                    <p className="text-sm font-medium">{pr.name}</p>
                    <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Pay date: {pr.payDate}</p>
                  </div>
                  <span className="text-xs font-medium text-green-600">Posted ✓</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <ModalV2 open={!!postingId} onClose={() => setPostingId(null)} title="Post Payroll Journal"
        footer={<>
          <button className="btn-secondary" onClick={() => setPostingId(null)}>Cancel</button>
          <button className="btn-primary" onClick={() => postingId && postMutation.mutate({ payRunId: postingId, journalDate, description: description || undefined })} disabled={postMutation.isPending}>Post</button>
        </>}
      >
        <div className="space-y-3">
          <p className="text-sm">Post this pay run to the General Ledger?</p>
          <div><label className="label">Journal Date</label><input type="date" value={journalDate} onChange={(e) => setJournalDate(e.target.value)} className="input" /></div>
          <div><label className="label">Description (optional)</label><input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="input" placeholder="Payroll posting" /></div>
        </div>
      </ModalV2>
    </div>
  );
}
