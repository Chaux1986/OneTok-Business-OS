import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, ModalV2 } from "../components/index.js";
import { useParams } from "react-router-dom";
import { toast } from "react-hot-toast";

interface ScheduleEntry {
  id: string; periodDate: string; amount: string;
  runningAccumulated: string; status: string;
}

interface FixedAsset {
  id: string; code: string; name: string; description?: string;
  category?: string; purchaseDate: string; purchaseCost: string;
  residualValue: string; usefulLifeMonths: string;
  depreciationMethod: string; currentValue: string;
  accumulatedDepreciation: string; status: string;
  location?: string; serialNumber?: string; schedule: ScheduleEntry[];
}

const fmt = (n: string) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 });

export function FixedAssetDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [showDeprModal, setShowDeprModal] = useState(false);
  const [deprAmount, setDeprAmount] = useState("");

  const { data: asset, isLoading } = useQuery({
    queryKey: ["fixed-asset", id],
    queryFn: async () => { const { data } = await api.get(`/fixed-assets/${id}`); return data.data as FixedAsset; },
  });

  const runDeprMutation = useMutation({
    mutationFn: async () => { const { data } = await api.post("/fixed-assets/run-depreciation", {}); return data.data; },
    onSuccess: (result: any[]) => { queryClient.invalidateQueries({ queryKey: ["fixed-asset", id] }); queryClient.invalidateQueries({ queryKey: ["fixed-assets"] }); toast.success(`Depreciation run: ${result.length} asset(s) processed`); },
    onError: (err: Error) => toast.error(err.message),
  });

  const depreciateMutation = useMutation({
    mutationFn: async (amount: number) => api.post(`/fixed-assets/${id}/depreciate`, { amount }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["fixed-asset", id] }); setShowDeprModal(false); setDeprAmount(""); toast.success("Depreciation recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <div className="page-container"><div className="animate-pulse space-y-4"><div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} /></div></div>;
  if (!asset) return <div className="page-container"><div className="text-center py-12"><h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Asset not found</h2></div></div>;

  const deprPct = Number(asset.purchaseCost) > 0 ? (Number(asset.accumulatedDepreciation) / Number(asset.purchaseCost) * 100).toFixed(1) : "0.0";

  return (
    <div className="page-container">
      <PageHeaderV2 title={`${asset.code} — ${asset.name}`} subtitle={`${asset.category ?? "Uncategorized"} · ${asset.status}`}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setShowDeprModal(true)} disabled={asset.status !== "active"}>Depreciate</button>
            <button className="btn-primary" onClick={() => runDeprMutation.mutate()} disabled={runDeprMutation.isPending}>
              {runDeprMutation.isPending ? "Running..." : "Run All"}
            </button>
          </div>
        } />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Purchase Cost</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(asset.purchaseCost)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Current Value</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-brand)" }}>{fmt(asset.currentValue)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Accum. Depreciation</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-danger)" }}>{fmt(asset.accumulatedDepreciation)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Depreciated</p>
          <p className="text-lg font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{deprPct}%</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Method</span><span style={{ color: "var(--color-text)" }}>{asset.depreciationMethod === "straight_line" ? "Straight Line" : "Declining Balance"}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Useful Life</span><span style={{ color: "var(--color-text)" }}>{asset.usefulLifeMonths} months</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Purchase Date</span><span style={{ color: "var(--color-text)" }}>{asset.purchaseDate}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Residual Value</span><span className="font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(asset.residualValue)}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Location</span><span style={{ color: "var(--color-text)" }}>{asset.location ?? "—"}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Serial</span><span style={{ color: "var(--color-text)" }}>{asset.serialNumber ?? "—"}</span></div>
          </div>
          {asset.description && <p className="text-sm pt-2" style={{ color: "var(--color-text-secondary)" }}>{asset.description}</p>}
        </div>

        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Value</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Purchase Cost</span><span className="font-mono font-semibold" style={{ color: "var(--color-text)" }}>{fmt(asset.purchaseCost)}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Current Value</span><span className="font-mono font-semibold" style={{ color: "var(--color-text)" }}>{fmt(asset.currentValue)}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Accumulated Depreciation</span><span className="font-mono" style={{ color: "var(--color-danger)" }}>{fmt(asset.accumulatedDepreciation)}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Residual Value</span><span className="font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(asset.residualValue)}</span></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Depreciation Schedule ({asset.schedule.length} entries)</h3>
        </div>
        {asset.schedule.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No depreciation entries yet. Run depreciation to generate the schedule.</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Date</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Running Total</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {asset.schedule.map((s) => (
                <tr key={s.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{s.periodDate}</td>
                  <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(s.amount)}</td>
                  <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text-muted)" }}>{fmt(s.runningAccumulated)}</td>
                  <td className="px-6 py-3 text-sm"><span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">{s.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ModalV2 open={showDeprModal} onClose={() => setShowDeprModal(false)} title="Record Depreciation"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowDeprModal(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => depreciateMutation.mutate(Number(deprAmount))} disabled={!deprAmount || Number(deprAmount) <= 0 || depreciateMutation.isPending}>
              {depreciateMutation.isPending ? "Saving..." : "Record"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Depreciation Amount</label>
            <input type="number" value={deprAmount} onChange={(e) => setDeprAmount(e.target.value)} className="input" placeholder="0.00" step="0.01" min="0" />
          </div>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Current value: {fmt(asset.currentValue)} · Residual: {fmt(asset.residualValue)}</p>
        </div>
      </ModalV2>
    </div>
  );
}
