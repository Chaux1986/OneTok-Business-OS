import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Serial { id: string; serialNo: string; productId: string; status: string; }

export function SerialNumbersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ productId: "", serialNo: "" });

  const { data: products } = useQuery({
    queryKey: ["products-list"],
    queryFn: async () => { const { data } = await api.get("/products?limit=1000"); return data.data as Array<{ id: string; name: string; sku: string }>; },
  });

  const { data: serials = [], isLoading } = useQuery({
    queryKey: ["serial-numbers"],
    queryFn: async () => { const { data } = await api.get("/serial-numbers"); return data.data as Serial[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/serial-numbers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["serial-numbers"] }); setShowForm(false); toast.success("Serial number created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/serial-numbers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["serial-numbers"] }); setDeletingId(null); toast.success("Serial number deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<Serial>[] = [
    { accessorKey: "serialNo", header: "Serial No", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.serialNo}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex gap-2"><button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingId(row.original.id)}>Delete</button></div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Serial Numbers" subtitle="Track individual units by serial number"
        actions={<button className="btn-primary text-xs" onClick={() => setShowForm(true)}>Add Serial</button>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={serials} isLoading={isLoading} searchable pageSize={10}
          emptyTitle="No serial numbers" emptyDescription="Add serial numbers to track individual units." />
      </div>
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Add Serial Number" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.productId || !form.serialNo}>Add</button></>}
      >
        <div className="grid gap-4">
          <div><label className="label">Product</label><select value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="input"><option value="">Select...</option>{(products || []).map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}</select></div>
          <div><label className="label">Serial Number</label><input value={form.serialNo} onChange={(e) => setForm((p) => ({ ...p, serialNo: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)} />
    </div>
  );
}
