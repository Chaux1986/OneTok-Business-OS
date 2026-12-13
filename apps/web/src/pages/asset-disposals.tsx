import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface AssetDisposal { id: string; assetId: string; disposalDate: string; disposalMethod: string; proceeds: string; cost: string; gainLoss: string; reason: string; notes: string; }
interface FixedAsset { id: string; name: string; code: string; currentValue: string; }

export function AssetDisposalsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AssetDisposal>>({ assetId: "", disposalDate: new Date().toISOString().split("T")[0], disposalMethod: "sold", proceeds: "0", reason: "", notes: "" });

  const { data: disposals = [], isLoading } = useQuery({
    queryKey: ["asset-disposals"],
    queryFn: async () => { const { data } = await api.get("/asset-disposals"); return data.data as AssetDisposal[]; },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["fixed-assets"],
    queryFn: async () => { const { data } = await api.get("/fixed-assets"); return data.data as FixedAsset[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AssetDisposal>) => api.post("/asset-disposals", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-disposals"] }); setShowForm(false); toast.success("Disposal recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/asset-disposals/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-disposals"] }); setDeletingId(null); toast.success("Disposal deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AssetDisposal>[] = [
    { accessorKey: "assetId", header: "Asset", cell: ({ row }) => <span className="text-sm font-medium">{assets.find((a) => a.id === row.original.assetId)?.name || "—"}</span> },
    { accessorKey: "disposalDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.disposalDate}</span> },
    { accessorKey: "disposalMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize">{row.original.disposalMethod}</span> },
    { accessorKey: "proceeds", header: "Proceeds", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.proceeds || "0").toLocaleString()}</span> },
    { accessorKey: "gainLoss", header: "Gain/Loss", cell: ({ row }) => {
      const val = parseFloat(row.original.gainLoss || "0");
      return <span className={`text-sm font-mono ${val >= 0 ? "text-green-600" : "text-danger-600"}`}>PGK {val.toLocaleString()}</span>;
    }},
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Asset Disposals" subtitle="Track asset disposals and proceeds."
        actions={<button className="btn-primary" onClick={() => { setForm({ assetId: "", disposalDate: new Date().toISOString().split("T")[0], disposalMethod: "sold", proceeds: "0", reason: "", notes: "" }); setShowForm(true); }}>New Disposal</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="asset-disposals"
        title="All disposals"
        subtitle="Search, sort, and export disposals"
        columns={columns} data={disposals} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No disposals" emptyDescription="Record asset disposals."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ assetId: "", disposalDate: new Date().toISOString().split("T")[0], disposalMethod: "sold", proceeds: "0", reason: "", notes: "" }); setShowForm(true); }}>Record Disposal</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Asset Disposal"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.assetId || !form.disposalMethod || createMutation.isPending}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Asset</label>
            <select value={form.assetId || ""} onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))} className="select"><option value="">Select asset</option>
              {assets.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name} (PGK {parseFloat(a.currentValue || "0").toLocaleString()})</option>)}
            </select>
          </div>
          <div><label className="label">Disposal Date</label><input type="date" value={form.disposalDate || ""} onChange={(e) => setForm((p) => ({ ...p, disposalDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Disposal Method</label><select value={form.disposalMethod || "sold"} onChange={(e) => setForm((p) => ({ ...p, disposalMethod: e.target.value }))} className="select"><option value="sold">Sold</option><option value="scrapped">Scrapped</option><option value="donated">Donated</option><option value="traded_in">Traded In</option><option value="returned">Returned</option><option value="other">Other</option></select></div>
          <div><label className="label">Proceeds (PGK)</label><input type="number" step="0.01" value={form.proceeds || "0"} onChange={(e) => setForm((p) => ({ ...p, proceeds: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Reason</label><textarea value={form.reason || ""} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
