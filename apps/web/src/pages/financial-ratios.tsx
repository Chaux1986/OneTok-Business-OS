import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

function RatioCard({ label, value, suffix = "", good = true }: { label: string; value: number; suffix?: string; good?: boolean }) {
  const color = good ? "#16a34a" : value > 0 ? "#ca8a04" : "#dc2626";
  return (
    <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
      <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>{label}</p>
      <p className="text-2xl font-bold" style={{ color }}>{value.toFixed(2)}{suffix}</p>
    </div>
  );
}

export function FinancialRatiosPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["financial-ratios"],
    queryFn: async () => { const { data } = await api.get("/api/financial-ratios"); return data.data ?? {}; },
  });

  const liquidity = useMemo(() => rawData.liquidity ?? {}, [rawData]);
  const solvency = useMemo(() => rawData.solvency ?? {}, [rawData]);
  const profitability = useMemo(() => rawData.profitability ?? {}, [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Financial Ratios" subtitle="Key financial metrics and performance indicators" />

      <div>
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Liquidity Ratios</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <RatioCard label="Current Ratio" value={liquidity.currentRatio ?? 0} good={(liquidity.currentRatio ?? 0) >= 1.5} />
          <RatioCard label="Quick Ratio" value={liquidity.quickRatio ?? 0} good={(liquidity.quickRatio ?? 0) >= 1} />
          <RatioCard label="Cash Ratio" value={liquidity.cashRatio ?? 0} good={(liquidity.cashRatio ?? 0) >= 0.5} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Solvency Ratios</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <RatioCard label="Debt to Equity" value={solvency.debtToEquity ?? 0} good={(solvency.debtToEquity ?? 0) < 1} />
          <RatioCard label="Return on Equity" value={solvency.returnOnEquity ?? 0} suffix="%" good={(solvency.returnOnEquity ?? 0) > 10} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Profitability Ratios</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <RatioCard label="Return on Assets" value={profitability.returnOnAssets ?? 0} suffix="%" good={(profitability.returnOnAssets ?? 0) > 5} />
          <RatioCard label="Profit Margin" value={profitability.profitMargin ?? 0} suffix="%" good={(profitability.profitMargin ?? 0) > 10} />
          <RatioCard label="Asset Turnover" value={profitability.assetTurnover ?? 0} good={(profitability.assetTurnover ?? 0) > 1} />
        </div>
      </div>
    </div>
  );
}
