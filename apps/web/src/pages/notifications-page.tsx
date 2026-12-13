import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

interface Notification {
  id: string; type: string; title: string; message: string | null;
  link: string | null; isRead: boolean; createdAt: string;
}

const typeIcons: Record<string, string> = {
  invoice: "📋", payment: "💰", leave: "📅", approval: "✅",
  system: "⚙️", reminder: "⏰", alert: "⚠️",
};

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", page],
    queryFn: async () => {
      const { data } = await api.get(`/notifications?page=${page}&limit=20`);
      return data.data as Notification[];
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: async () => api.post("/notifications/read-all"),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["notifications"] }); toast.success("All marked as read"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteNotif = useMutation({
    mutationFn: async (id: string) => api.delete(`/notifications/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["notifications"] }); toast.success("Notification deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const notifications = data ?? [];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Notifications" subtitle="Review system notifications and updates."
        actions={
          notifications.length > 0 && (
            <button onClick={() => markAllRead.mutate()} className="btn-secondary text-sm">Mark All Read</button>
          )
        } />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-surface)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>No notifications</h2>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>You're all caught up.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="card p-4 flex items-start gap-3 transition-all"
              style={{ opacity: n.isRead ? 0.6 : 1 }}
            >
              <span className="text-lg flex-shrink-0 mt-0.5">{typeIcons[n.type] || "🔔"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{n.title}</p>
                    {n.message && <p className="text-sm mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{n.message}</p>}
                  </div>
                  <span className="text-xs whitespace-nowrap flex-shrink-0" style={{ color: "var(--color-text-muted)" }}>
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {!n.isRead && (
                    <button onClick={() => markRead.mutate(n.id)} className="text-xs font-medium" style={{ color: "var(--color-brand)" }}>Mark read</button>
                  )}
                  {n.link && <a href={n.link} className="text-xs font-medium" style={{ color: "var(--color-brand)" }}>View</a>}
                  <button onClick={() => { if (confirm("Delete this notification?")) deleteNotif.mutate(n.id); }} className="text-xs" style={{ color: "var(--color-text-muted)" }}>Delete</button>
                </div>
              </div>
            </div>
          ))}
          {notifications.length >= 20 && (
            <div className="flex justify-center pt-4">
              <button onClick={() => setPage((p) => p + 1)} className="btn-secondary">Load More</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
