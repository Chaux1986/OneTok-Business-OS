import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface TaxReturn {
  id: string; period: string; taxType: string; startDate: string;
  endDate: string; totalSales: string; totalPurchases: string;
  taxOnSales: string; taxOnPurchases: string; netTaxPayable: string;
  status: string; filedDate: string | null;
}

const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

export function TaxReturnDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [showCalc, setShowCalc] = useState(false);
  const [confirmFile, setConfirmFile] = useState(false);
  const [calcForm, setCalcForm] = useState({ totalSales: "", totalPurchases: "" });

  const { data: taxReturn, isLoading, error } = useQuery({
    queryKey: ["tax-return", id],
    queryFn: async () => { const { data } = await api.get(`/tax-returns/${id}`); return data.data as TaxReturn; },
    enabled: !!id,
  });

  const calculateMutation = useMutation({
    mutationFn: async (d: typeof calcForm) => api.post(`/tax-returns/${id}/calculate`, { totalSales: Number(d.totalSales), totalPurchases: Number(d.totalPurchases) }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-return", id] }); setShowCalc(false); toast.success("Tax calculated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const fileMutation = useMutation({
    mutationFn: async () => api.post(`/tax-returns/${id}/file`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tax-return", id] }); setConfirmFile(false); toast.success("Tax return filed"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !taxReturn) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Tax return not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This tax return could not be loaded or does not exist.</p>
          <Link to="/tax-returns" className="btn-primary">Back to Tax Returns</Link>
        </div>
      </div>
    );
  }

  const isDraft = taxReturn.status === "draft";
  const hasCalculated = Number(taxReturn.totalSales) > 0 || Number(taxReturn.totalPurchases) > 0;
  const canFile = isDraft && hasCalculated;

  return (
    <div className="page-container">
      <PageHeaderV2 title={`Tax Return ${taxReturn.period}`} subtitle={taxReturn.taxType}
        actions={
          <div className="flex gap-2">
            {isDraft && <button className="btn-primary" onClick={() => { setCalcForm({ totalSales: taxReturn.totalSales, totalPurchases: taxReturn.totalPurchases }); setShowCalc(true); }}>{hasCalculated ? "Recalculate" : "Calculate"}</button>}
            {canFile && <button className="btn-primary" onClick={() => setConfirmFile(true)} disabled={fileMutation.isPending}>{fileMutation.isPending ? "Filing..." : "File Return"}</button>}
          </div>
        } />

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="card p-5" style={{ borderTopColor: "var(--color-success)", borderTopWidth: 3 }}>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total Sales</p>
          <p className="text-xl font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(taxReturn.totalSales)}</p>
        </div>
        <div className="card p-5" style={{ borderTopColor: "var(--color-danger)", borderTopWidth: 3 }}>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total Purchases</p>
          <p className="text-xl font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(taxReturn.totalPurchases)}</p>
        </div>
        <div className="card p-5" style={{ borderTopColor: Number(taxReturn.netTaxPayable) >= 0 ? "var(--color-warning)" : "var(--color-success)", borderTopWidth: 3 }}>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Net Tax Payable</p>
          <p className="text-xl font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(taxReturn.netTaxPayable)}</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Period</p>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{taxReturn.period}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Tax Type</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{taxReturn.taxType}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Start Date</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{taxReturn.startDate}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>End Date</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{taxReturn.endDate}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Tax On Sales</p>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(taxReturn.taxOnSales)}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Tax On Purchases</p>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(taxReturn.taxOnPurchases)}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Filed Date</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{taxReturn.filedDate || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={taxReturn.status} />
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Tax Breakdown</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2" style={{ borderBottomColor: "var(--color-border)", borderBottomWidth: 1 }}>
            <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Tax on Sales (10% of {fmt(taxReturn.totalSales)})</span>
            <span className="text-sm font-mono font-medium text-green-600">{fmt(taxReturn.taxOnSales)}</span>
          </div>
          <div className="flex justify-between items-center py-2" style={{ borderBottomColor: "var(--color-border)", borderBottomWidth: 1 }}>
            <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Tax on Purchases (10% of {fmt(taxReturn.totalPurchases)})</span>
            <span className="text-sm font-mono font-medium text-red-600">({fmt(taxReturn.taxOnPurchases)})</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Net Tax Payable</span>
            <span className="text-sm font-mono font-bold" style={{ color: Number(taxReturn.netTaxPayable) >= 0 ? "var(--color-text)" : "var(--color-success)" }}>{fmt(taxReturn.netTaxPayable)}</span>
          </div>
        </div>
      </div>

      <ModalV2 open={showCalc} onClose={() => setShowCalc(false)} title={hasCalculated ? "Recalculate Tax" : "Calculate Tax"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowCalc(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => calculateMutation.mutate(calcForm)} disabled={!calcForm.totalSales || !calcForm.totalPurchases || calculateMutation.isPending}>
              {calculateMutation.isPending ? "Calculating..." : "Calculate"}
            </button>
          </>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Total Sales (excluding tax)</label>
            <input type="number" value={calcForm.totalSales} onChange={(e) => setCalcForm((p) => ({ ...p, totalSales: e.target.value }))} className="input" placeholder="0.00" step="0.01" />
          </div>
          <div>
            <label className="label">Total Purchases (excluding tax)</label>
            <input type="number" value={calcForm.totalPurchases} onChange={(e) => setCalcForm((p) => ({ ...p, totalPurchases: e.target.value }))} className="input" placeholder="0.00" step="0.01" />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={confirmFile}
        onClose={() => setConfirmFile(false)}
        onConfirm={() => fileMutation.mutate()}
        title="File Tax Return"
        message={`File tax return for ${taxReturn.period}? Net payable: ${fmt(taxReturn.netTaxPayable)}. This action cannot be undone.`}
        confirmLabel="File Return"
      />
    </div>
  );
}
