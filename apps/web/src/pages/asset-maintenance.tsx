import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface AssetMaintenance { id: string; assetId: string; maintenanceDate: string; maintenanceType: string; description: string; cost: string; provider: string; notes: string; nextMaintenanceDate: string; }
interface FixedAsset { id: string; name: string; code: string; }

export function AssetMaintenancePage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AssetMaintenance>>({ assetId: "", maintenanceDate: new Date().toISOString().split("T")[0], maintenanceType: "repair", description: "", cost: "0", provider: "", notes: "", nextMaintenanceDate: "" });

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["asset-maintenance"],
    queryFn: async () => { const { data } = await api.get("/asset-maintenance"); return data.data as AssetMaintenance[]; },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["fixed-assets"],
    queryFn: async () => { const { data } = await api.get("/fixed-assets"); return data.data as FixedAsset[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<AssetMaintenance>) => api.post("/asset-maintenance", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-maintenance"] }); setShowForm(false); toast.success("Maintenance record created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/asset-maintenance/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["asset-maintenance"] }); setDeletingId(null); toast.success("Record deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<AssetMaintenance>[] = [
    { accessorKey: "assetId", header: "Asset", cell: ({ row }) => <span className="text-sm font-medium">{assets.find((a) => a.id === row.original.assetId)?.name || "—"}</span> },
    { accessorKey: "maintenanceDate", header: "Date", cell: ({ row }) => <span className="text-sm">{row.original.maintenanceDate}</span> },
    { accessorKey: "maintenanceType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.maintenanceType}</span> },
    { accessorKey: "cost", header: "Cost", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.cost || "0").toLocaleString()}</span> },
    { accessorKey: "provider", header: "Provider", cell: ({ row }) => <span className="text-sm">{row.original.provider || "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Asset Maintenance" subtitle="Track scheduled and completed asset maintenance."
        actions={<button className="btn-primary" onClick={() => { setForm({ assetId: "", maintenanceDate: new Date().toISOString().split("T")[0], maintenanceType: "repair", description: "", cost: "0", provider: "", notes: "", nextMaintenanceDate: "" }); setShowForm(true); }}>New Record</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="asset-maintenance"
        title="All asset maintenance records"
        subtitle="Search, sort, and export asset maintenance records"
        columns={columns} data={records} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No maintenance records" emptyDescription="Track asset maintenance and servicing."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ assetId: "", maintenanceDate: new Date().toISOString().split("T")[0], maintenanceType: "repair", description: "", cost: "0", provider: "", notes: "", nextMaintenanceDate: "" }); setShowForm(true); }}>Create Record</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Record Maintenance"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.assetId || !form.maintenanceType || createMutation.isPending}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Asset</label>
            <select value={form.assetId || ""} onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))} className="select"><option value="">Select asset</option>
              {assets.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
          </div>
          <div><label className="label">Maintenance Date</label><input type="date" value={form.maintenanceDate || ""} onChange={(e) => setForm((p) => ({ ...p, maintenanceDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><select value={form.maintenanceType || "repair"} onChange={(e) => setForm((p) => ({ ...p, maintenanceType: e.target.value }))} className="select"><option value="repair">Repair</option><option value="service">Service</option><option value="inspection">Inspection</option><option value="upgrade">Upgrade</option><option value="calibration">Calibration</option><option value="other">Other</option></select></div>
          <div><label className="label">Cost (PGK)</label><input type="number" step="0.01" value={form.cost || "0"} onChange={(e) => setForm((p) => ({ ...p, cost: e.target.value }))} className="input" /></div>
          <div><label className="label">Provider</label><input value={form.provider || ""} onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))} className="input" /></div>
          <div><label className="label">Next Maintenance</label><input type="date" value={form.nextMaintenanceDate || ""} onChange={(e) => setForm((p) => ({ ...p, nextMaintenanceDate: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description || ""} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea value={form.notes || ""} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
