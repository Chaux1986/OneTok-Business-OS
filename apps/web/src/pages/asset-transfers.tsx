import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface AssetTransfer { id: string; assetId: string; fromLocation: string; toLocation: string; fromDepartment: string; toDepartment: string; transferDate: string; reason: string; authorizedBy: string; notes: string; }
interface FixedAsset { id: string; name: string; code: string; }

export function AssetTransfersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AssetTransfer>>({ assetId: "", toLocation: "", fromLocation: "", toDepartment: "", fromDepartment: "", transferDate: new Date().toISOString().split("T")[0], reason: "", authorizedBy: "", notes: "" });

  const { data: transfers = [], isLoading } = useQuery({
    queryKey: ["asset-transfers"],
    queryFn: async () => { const { data } = await api.get("/asset-transfers"); return data.data as AssetTransfer[]; },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["fixed-assets"],
    queryFn: async () => { const { data } = await api.get("/fixed-assets"); return data.data as FixedAsset[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AssetTransfer>) => api.post("/asset-transfers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-transfers"] }); setShowForm(false); toast.success("Transfer recorded"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/asset-transfers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-transfers"] }); setDeletingId(null); toast.success("Transfer deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AssetTransfer>[] = [
    { accessorKey: "assetId", header: "Asset", cell: ({ row }) => <span className="text-sm font-medium">{assets.find((a) => a.id === row.original.assetId)?.name || "—"}</span> },
    { accessorKey: "fromLocation", header: "From", cell: ({ row }) => <span className="text-sm">{row.original.fromLocation || "—"}</span> },
    { accessorKey: "toLocation", header: "To", cell: ({ row }) => <span className="text-sm">{row.original.toLocation}</span> },
    { accessorKey: "transferDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.transferDate}</span> },
    { accessorKey: "authorizedBy", header: "Authorized", cell: ({ row }) => <span className="text-sm">{row.original.authorizedBy || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Asset Transfers" subtitle="Record transfers of assets between locations."
        actions={<button className="btn-primary" onClick={() => { setForm({ assetId: "", toLocation: "", fromLocation: "", toDepartment: "", fromDepartment: "", transferDate: new Date().toISOString().split("T")[0], reason: "", authorizedBy: "", notes: "" }); setShowForm(true); }}>New Transfer</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="asset-transfers"
        title="All transfers"
        subtitle="Search, sort, and export transfers"
        columns={columns} data={transfers} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No transfers" emptyDescription="Record asset location transfers."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ assetId: "", toLocation: "", fromLocation: "", toDepartment: "", fromDepartment: "", transferDate: new Date().toISOString().split("T")[0], reason: "", authorizedBy: "", notes: "" }); setShowForm(true); }}>Record Transfer</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Asset Transfer"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.assetId || !form.toLocation || createMutation.isPending}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Asset</label>
            <select value={form.assetId || ""} onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))} className="select"><option value="">Select asset</option>
              {assets.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
          </div>
          <div><label className="label">From Location</label><input value={form.fromLocation || ""} onChange={(e) => setForm((p) => ({ ...p, fromLocation: e.target.value }))} className="input" /></div>
          <div><label className="label">To Location</label><input value={form.toLocation || ""} onChange={(e) => setForm((p) => ({ ...p, toLocation: e.target.value }))} className="input" /></div>
          <div><label className="label">From Department</label><input value={form.fromDepartment || ""} onChange={(e) => setForm((p) => ({ ...p, fromDepartment: e.target.value }))} className="input" /></div>
          <div><label className="label">To Department</label><input value={form.toDepartment || ""} onChange={(e) => setForm((p) => ({ ...p, toDepartment: e.target.value }))} className="input" /></div>
          <div><label className="label">Transfer Date</label><input type="date" value={form.transferDate || ""} onChange={(e) => setForm((p) => ({ ...p, transferDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Authorized By</label><input value={form.authorizedBy || ""} onChange={(e) => setForm((p) => ({ ...p, authorizedBy: e.target.value }))} className="input" /></div>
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
