import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";

const CURRENCIES = ["PGK", "AUD", "USD", "NZD", "GBP", "EUR", "SGD", "JPY", "CNY", "FJD"];

interface ExchangeRate {
  id: string; fromCurrency: string; toCurrency: string;
  rate: string; isActive: boolean;
}

function fmtRate(r: string) {
  return Number(r).toFixed(6);
}

export function ExchangeRatesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ fromCurrency: "PGK", toCurrency: "USD", rate: "" });
  const [convertForm, setConvertForm] = useState({ amount: "", from: "PGK", to: "USD" });
  const [convertResult, setConvertResult] = useState<string | null>(null);

  const { data: rates = [], isLoading } = useQuery({
    queryKey: ["exchange-rates"],
    queryFn: async () => { const { data } = await api.get("/exchange-rates"); return data.data as ExchangeRate[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/exchange-rates", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["exchange-rates"] }); setShowForm(false); setEditingId(null); setForm({ fromCurrency: "PGK", toCurrency: "USD", rate: "" }); toast.success("Exchange rate saved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: ExchangeRate) {
    setForm({ fromCurrency: row.fromCurrency, toCurrency: row.toCurrency, rate: row.rate });
    setEditingId(row.id);
    setShowForm(true);
  }

  async function handleConvert() {
    try {
      const { data } = await api.get("/exchange-rates/convert", { params: { amount: convertForm.amount, from: convertForm.from, to: convertForm.to } });
      const result = data.data;
      setConvertResult(`${convertForm.amount} ${result.fromCurrency} = ${Number(result.amount).toFixed(2)} ${result.toCurrency} (rate: ${fmtRate(result.rate)})`);
    } catch (err: any) {
      toast.error(err.message || "Conversion failed");
    }
  }

  const columns: ColumnDef<ExchangeRate>[] = [
    { accessorKey: "fromCurrency", header: "From", cell: ({ row }) => <span className="text-sm font-mono font-medium">{row.original.fromCurrency}</span> },
    { accessorKey: "toCurrency", header: "To", cell: ({ row }) => <span className="text-sm font-mono font-medium">{row.original.toCurrency}</span> },
    { accessorKey: "rate", header: "Rate", cell: ({ row }) => <span className="text-sm font-mono">{fmtRate(row.original.rate)}</span> },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: ({ row }) => row.original.isActive
        ? <span className="text-xs font-medium text-success-600">Active</span>
        : <span className="text-xs font-medium text-text-muted">Inactive</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>,
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Exchange Rates" subtitle="Create, review, and manage rate pairs."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Rate</button>}
      />

      <div className="card p-4 mb-6">
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Currency Converter</h3>
        <div className="flex items-end gap-3 flex-wrap">
          <div>
            <label className="label">Amount</label>
            <input type="number" value={convertForm.amount} onChange={(e) => setConvertForm((p) => ({ ...p, amount: e.target.value }))} className="input w-32" placeholder="100" />
          </div>
          <div>
            <label className="label">From</label>
            <select value={convertForm.from} onChange={(e) => setConvertForm((p) => ({ ...p, from: e.target.value }))} className="input">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">To</label>
            <select value={convertForm.to} onChange={(e) => setConvertForm((p) => ({ ...p, to: e.target.value }))} className="input">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button className="btn-primary" onClick={handleConvert} disabled={!convertForm.amount}>Convert</button>
          <div className="flex items-center justify-between gap-2" style={{ color: "var(--color-text)" }}>
            {convertResult && (
              <span className="text-sm font-medium">{convertResult}</span>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            exportable={true}
            exportFilename="exchange-rates"
            title="All rate pairs"
            subtitle="Search, sort, and export rate pairs"
            columns={columns}
            data={rates}
            searchable={false}
            pageSize={20}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Exchange Rate" : "Add Exchange Rate"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.rate}>
              {editingId ? "Update" : "Save"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">From Currency</label>
            <select value={form.fromCurrency} onChange={(e) => setForm((p) => ({ ...p, fromCurrency: e.target.value }))} className="input">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">To Currency</label>
            <select value={form.toCurrency} onChange={(e) => setForm((p) => ({ ...p, toCurrency: e.target.value }))} className="input">
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Rate</label>
            <input value={form.rate} onChange={(e) => setForm((p) => ({ ...p, rate: e.target.value }))} className="input" placeholder="e.g. 0.78" step="0.000001" />
          </div>
        </div>
      </ModalV2>
    </div>
  );
}
