import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

interface PayRun { id: string; name: string; number: string; status: string; }

export function PayrollExportsPage() {
  const [payRunId, setPayRunId] = useState("");
  const [format, setFormat] = useState("csv");

  const { data: payRuns = [] } = useQuery({
    queryKey: ["pay-runs"],
    queryFn: async () => { const { data } = await api.get("/pay-runs"); return data.data as PayRun[]; },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      if (!payRunId) { toast.error("Select a pay run"); return; }
      const { data } = await api.get("/payroll-exports/export", { params: { payRunId, format } });
      if (format === "json") {
        const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = data.filename || "export.json"; a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([data], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = data.filename || "export.csv"; a.click();
        URL.revokeObjectURL(url);
      }
      toast.success("Export downloaded");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="page-container">
      <PageHeaderV2 title="Payroll Exports" subtitle="Export payroll data for compliance reporting" />
      <div className="card p-6 max-w-lg mx-auto mt-8">
        <h3 className="text-lg font-semibold mb-4">Export Payroll Data</h3>
        <div className="space-y-4">
          <div><label className="label">Pay Run</label>
            <select value={payRunId} onChange={(e) => setPayRunId(e.target.value)} className="select">
              <option value="">Select pay run</option>
              {payRuns.map((pr) => <option key={pr.id} value={pr.id}>{pr.number} - {pr.name} ({pr.status})</option>)}
            </select>
          </div>
          <div><label className="label">Format</label>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="select">
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </div>
          <button className="btn-primary w-full" onClick={() => exportMutation.mutate()} disabled={!payRunId || exportMutation.isPending}>
            {exportMutation.isPending ? "Exporting..." : "Download Export"}
          </button>
        </div>
      </div>
    </div>
  );
}
