import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface LeaveRequest {
  id: string; employeeId: string; leaveType: string; startDate: string;
  endDate: string; days: number; reason: string | null;
  status: string; approvedBy: string | null;
}

export function LeaveRequestsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ leaveType: "annual", startDate: "", endDate: "", reason: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["leave-requests"],
    queryFn: async () => { const { data } = await api.get("/leave-requests"); return data.data as LeaveRequest[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/leave-requests", d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
      setShowForm(false);
      setForm({ leaveType: "annual", startDate: "", endDate: "", reason: "" });
      toast.success("Leave request created");
    },
    onError: () => toast.error("Failed to create leave request"),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/leave-requests/${editingId}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-requests"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ leaveType: "annual", startDate: "", endDate: "", reason: "" });
      toast.success("Leave request updated");
    },
    onError: () => toast.error("Failed to update leave request"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/leave-requests/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave request deleted"); },
    onError: () => toast.error("Failed to delete leave request"),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/leave-requests/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave request approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/leave-requests/${id}/reject`, { notes: "Rejected" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave request rejected"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<LeaveRequest>[] = [
    {
      accessorKey: "leaveType",
      header: "Type",
      cell: (info) => <span style={{ color: "var(--color-text)" }} className="text-sm font-medium capitalize">{info.getValue<string>()}</span>,
    },
    {
      accessorKey: "startDate",
      header: "Start",
      cell: (info) => <span style={{ color: "var(--color-text-secondary)" }} className="text-sm">{info.getValue<string>()}</span>,
    },
    {
      accessorKey: "endDate",
      header: "End",
      cell: (info) => <span style={{ color: "var(--color-text-secondary)" }} className="text-sm">{info.getValue<string>()}</span>,
    },
    {
      accessorKey: "days",
      header: "Days",
      cell: (info) => <span style={{ color: "var(--color-text)" }} className="text-sm text-center">{info.getValue<number>()}</span>,
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: (info) => <span style={{ color: "var(--color-text-secondary)" }} className="text-sm">{info.getValue<string>() || "—"}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusBadge status={info.getValue<string>()} />,
    },
    {
      accessorKey: "id",
      header: "Actions",
      cell: (info) => {
        const row = info.row.original;
        return (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
            {row.status === "pending" && (
              <>
                <button onClick={(e) => { e.stopPropagation(); approveMutation.mutate(row.id); }} style={{ color: "var(--color-success)", fontSize: "0.75rem", fontWeight: 500 }}>Approve</button>
                <button onClick={(e) => { e.stopPropagation(); rejectMutation.mutate(row.id); }} style={{ color: "var(--color-danger)", fontSize: "0.75rem", fontWeight: 500 }}>Reject</button>
              </>
            )}
            <button onClick={(e) => { e.stopPropagation(); handleEdit(row); }} className="btn-ghost text-xs">Edit</button>
            <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.id); }} className="btn-ghost text-xs" style={{ color: "var(--color-danger)" }}>Delete</button>
          </div>
        );
      },
    },
  ];

  function handleEdit(row: LeaveRequest) {
    setForm({ leaveType: row.leaveType, startDate: row.startDate, endDate: row.endDate, reason: row.reason ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Leave Requests"
        subtitle={`${requests.length} requests`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Leave Request</button>}
      />

      <AdvancedDataTable
        columns={columns}
        data={requests}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No leave requests yet"
        emptyDescription="Add your first leave request to get started."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Add Leave Request</button>}
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Leave Request" : "New Leave Request"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={createMutation.isPending || updateMutation.isPending || !form.startDate || !form.endDate}>
              {editingId ? "Update" : createMutation.isPending ? "Creating..." : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))} className="input">
              <option value="annual">Annual</option>
              <option value="sick">Sick</option>
              <option value="personal">Personal</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">End Date</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Reason</label>
            <textarea value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="input" rows={3} />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
