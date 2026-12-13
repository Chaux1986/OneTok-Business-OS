import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface AssetValuation { id: string; assetId: string; valuationDate: string; previousValue: string; newValue: string; changeAmount: string; changePercent: string; valuationMethod: string; performedBy: string; notes: string; }
interface FixedAsset { id: string; name: string; code: string; currentValue: string; }

export function AssetValuationsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AssetValuation>>({ assetId: "", valuationDate: new Date().toISOString().split("T")[0], newValue: "0", valuationMethod: "market", performedBy: "", notes: "" });

  const { data: valuations = [], isLoading } = useQuery({
    queryKey: ["asset-valuations"],
    queryFn: async () => { const { data } = await api.get("/asset-valuations"); return data.data as AssetValuation[]; },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["fixed-assets"],
    queryFn: async () => { const { data } = await api.get("/fixed-assets"); return data.data as FixedAsset[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AssetValuation>) => api.post("/asset-valuations", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-valuations"] }); queryClient.invalidateQueries({ queryKey: ["fixed-assets"] }); setShowForm(false); toast.success("Valuation recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/asset-valuations/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-valuations"] }); setDeletingId(null); toast.success("Valuation deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AssetValuation>[] = [
    { accessorKey: "assetId", header: "Asset", cell: ({ row }) => <span className="text-sm font-medium">{assets.find((a) => a.id === row.original.assetId)?.name || "—"}</span> },
    { accessorKey: "valuationDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.valuationDate}</span> },
    { accessorKey: "previousValue", header: "Previous Value", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.previousValue || "0").toLocaleString()}</span> },
    { accessorKey: "newValue", header: "New Value", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.newValue).toLocaleString()}</span> },
    { accessorKey: "valuationMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize">{row.original.valuationMethod || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Asset Valuations" subtitle="Review asset revaluations and book values."
        actions={<button className="btn-primary" onClick={() => { setForm({ assetId: "", valuationDate: new Date().toISOString().split("T")[0], newValue: "0", valuationMethod: "market", performedBy: "", notes: "" }); setShowForm(true); }}>New Valuation</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="asset-valuations"
        title="All valuations"
        subtitle="Search, sort, and export valuations"
        columns={columns} data={valuations} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No valuations" emptyDescription="Record asset revaluations."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ assetId: "", valuationDate: new Date().toISOString().split("T")[0], newValue: "0", valuationMethod: "market", performedBy: "", notes: "" }); setShowForm(true); }}>Record Valuation</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Asset Valuation"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.assetId || !form.newValue || createMutation.isPending}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Asset</label>
            <select value={form.assetId || ""} onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))} className="select"><option value="">Select asset</option>
              {assets.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name} (Current: PGK {parseFloat(a.currentValue || "0").toLocaleString()})</option>)}
            </select>
          </div>
          <div><label className="label">Valuation Date</label><input type="date" value={form.valuationDate || ""} onChange={(e) => setForm((p) => ({ ...p, valuationDate: e.target.value }))} className="input" /></div>
          <div><label className="label">New Value (PGK)</label><input type="number" step="0.01" value={form.newValue || "0"} onChange={(e) => setForm((p) => ({ ...p, newValue: e.target.value }))} className="input" /></div>
          <div><label className="label">Valuation Method</label><select value={form.valuationMethod || "market"} onChange={(e) => setForm((p) => ({ ...p, valuationMethod: e.target.value }))} className="select"><option value="market">Market Value</option><option value="appraisal">Appraisal</option><option value="replacement">Replacement Cost</option><option value="book">Book Value</option><option value="other">Other</option></select></div>
          <div><label className="label">Performed By</label><input value={form.performedBy || ""} onChange={(e) => setForm((p) => ({ ...p, performedBy: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
