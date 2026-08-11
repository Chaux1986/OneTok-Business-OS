import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface PurchaseRequest {
  id: string; number: string; requestedBy: string; date: string;
  requiredDate: string; status: string; priority: string; department: string;
}

interface User { id: string; name: string; }

export function PurchaseRequestsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    requestedBy: "", date: new Date().toISOString().split("T")[0],
    requiredDate: "", priority: "medium", department: "", description: "", notes: "",
    lines: [{ description: "", quantity: "1", estimatedUnitPrice: "0" }] as { description: string; quantity: string; estimatedUnitPrice: string }[],
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["purchase-requests"],
    queryFn: async () => { const { data } = await api.get("/purchase-requests"); return data.data as PurchaseRequest[]; },
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => { const { data } = await api.get("/users"); return data.data as User[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/purchase-requests", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["purchase-requests"] }); setShowForm(false); toast.success("Purchase request created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/purchase-requests/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["purchase-requests"] }); setDeletingId(null); toast.success("Purchase request deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getUserName(id: string) { return users.find((u) => u.id === id)?.name || "—"; }

  function handleEdit(row: PurchaseRequest) {
    setForm((p) => ({ ...p, requestedBy: row.requestedBy, date: row.date, requiredDate: row.requiredDate || "", priority: row.priority, department: row.department || "" }));
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<PurchaseRequest>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "department", header: "Department", cell: ({ row }) => <span className="text-sm">{row.original.department || "—"}</span> },
    { accessorKey: "requestedBy", header: "Requested By", cell: ({ row }) => <span className="text-sm">{getUserName(row.original.requestedBy)}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="text-right flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Purchase Requests" subtitle={`${requests.length} requests`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Request</button>}
      />
      <AdvancedDataTable columns={columns} data={requests} isLoading={isLoading} searchable={true} pageSize={10}
        onRowClick={(row) => navigate(`/purchase-requests/${row.id}`)}
        emptyTitle="No purchase requests" emptyDescription="Create your first purchase request."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Request</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Request" : "Create Purchase Request"} size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.requestedBy || createMutation.isPending}>Create</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Requested By</label>
            <select value={form.requestedBy} onChange={(e) => setForm((p) => ({ ...p, requestedBy: e.target.value }))} className="select">
              <option value="">Select user</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Required Date</label>
            <input type="date" value={form.requiredDate} onChange={(e) => setForm((p) => ({ ...p, requiredDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Priority</label>
            <select value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="select">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="label">Department</label>
            <input type="text" value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} className="input" />
          </div>
        </div>
        <div className="space-y-2">
          {form.lines.map((line, i) => (
            <div key={i} className="flex gap-2">
              <input placeholder="Description" value={line.description} onChange={(e) => { const lines = [...form.lines]; lines[i].description = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input flex-1" />
              <input placeholder="Qty" value={line.quantity} onChange={(e) => { const lines = [...form.lines]; lines[i].quantity = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-20 text-right" />
              <input placeholder="Est. Price" value={line.estimatedUnitPrice} onChange={(e) => { const lines = [...form.lines]; lines[i].estimatedUnitPrice = e.target.value; setForm((p) => ({ ...p, lines })); }} className="input w-28 text-right" />
            </div>
          ))}
          <button onClick={() => setForm((p) => ({ ...p, lines: [...p.lines, { description: "", quantity: "1", estimatedUnitPrice: "0" }] }))} className="text-sm text-brand-600 hover:text-brand-700 font-medium">+ Add Line</button>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
