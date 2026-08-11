import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Session {
  id: string;
  userId: string;
  userAgent: string | null;
  ipAddress: string | null;
  isRevoked: boolean;
  expiresAt: string;
  createdAt: string;
}

export function SessionsPage() {
  const queryClient = useQueryClient();
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => { const { data } = await api.get("/sessions"); return data.data as Session[]; },
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sessions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sessions"] }); toast.success("Session revoked"); },
    onError: () => toast.error("Failed to revoke session"),
  });

  const revokeAllMutation = useMutation({
    mutationFn: async () => api.delete("/sessions"),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sessions"] }); toast.success("All sessions revoked"); },
    onError: () => toast.error("Failed to revoke all sessions"),
  });

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleString();
  }

  const columns: ColumnDef<Session>[] = [
    {
      id: "ipAddress",
      header: "IP Address",
      cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.ipAddress || "—"}</span>,
    },
    {
      id: "userAgent",
      header: "User Agent",
      cell: ({ row }) => <span className="text-sm max-w-[200px] truncate block" style={{ color: "var(--color-text-secondary)" }}>{row.original.userAgent || "—"}</span>,
    },
    {
      id: "createdAt",
      header: "Created",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: "expiresAt",
      header: "Expires",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{formatDate(row.original.expiresAt)}</span>,
    },
    {
      id: "isRevoked",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.isRevoked ? "revoked" : "active"} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="text-right">
          {!row.original.isRevoked
            ? <button onClick={(e) => { e.stopPropagation(); setRevokingId(row.original.id); }} className="text-sm" style={{ color: "var(--color-danger)" }}>Revoke</button>
            : null}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Sessions"
        subtitle="Manage your active sessions"
        actions={
          <button
            className="btn-danger"
            onClick={() => setRevokingAll(true)}
            disabled={revokeAllMutation.isPending}
          >
            {revokeAllMutation.isPending ? "Revoking..." : "Revoke All Sessions"}
          </button>
        }
      />

      <AdvancedDataTable
        columns={columns}
        data={sessions}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        emptyTitle="No active sessions"
        emptyDescription="Sessions will appear here."
      />

      <ConfirmDialog
        open={!!revokingId}
        title="Revoke Session"
        message="Are you sure you want to revoke this session? The user will be signed out."
        confirmLabel="Revoke"
        variant="danger"
        isLoading={revokeMutation.isPending}
        onConfirm={() => revokingId && revokeMutation.mutate(revokingId)}
        onClose={() => setRevokingId(null)}
      />
      <ConfirmDialog
        open={revokingAll}
        title="Revoke All Sessions"
        message="Are you sure you want to revoke ALL sessions? All users will be signed out."
        confirmLabel="Revoke All"
        variant="danger"
        isLoading={revokeAllMutation.isPending}
        onConfirm={() => { revokeAllMutation.mutate(); setRevokingAll(false); }}
        onClose={() => setRevokingAll(false)}
      />
    </div>
  );
}
