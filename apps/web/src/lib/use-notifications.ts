import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "./api.js";

export interface Notification {
  id: string;
  companyId: string;
  userId: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  metadata: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

function useSSE(onNotification: (n: Notification) => void) {
  const sourceRef = useRef<EventSource | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let reconnectDelay = 3000;
    const base = (api.defaults.baseURL || "/api") as string;

    function scheduleReconnect() {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      reconnectRef.current = setTimeout(connect, reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, 30000);
    }

    function openStream(ticket: string) {
      const url = `${base}/notifications/stream?token=${encodeURIComponent(ticket)}`;
      const source = new EventSource(url);
      sourceRef.current = source;

      source.addEventListener("connected", () => {
        reconnectDelay = 3000;
      });

      source.addEventListener("notification", (e) => {
        try {
          const notification = JSON.parse(e.data) as Notification;
          onNotification(notification);
        } catch {
          // ignore parse errors
        }
      });

      source.onerror = () => {
        source.close();
        scheduleReconnect();
      };
    }

    function connect() {
      api
        .post("/notifications/ticket")
        .then(({ data }) => {
          const ticket = data?.data?.token as string | undefined;
          if (!ticket) throw new Error("No SSE ticket returned");
          openStream(ticket);
        })
        .catch(scheduleReconnect);
    }

    connect();

    return () => {
      if (sourceRef.current) sourceRef.current.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, [onNotification]);
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications?page=1&limit=20");
      setNotifications(data.data ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      console.warn("Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    intervalRef.current = setInterval(fetchNotifications, 30_000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchNotifications]);

  const handleSSENotification = useCallback((notification: Notification) => {
    setNotifications((prev) => [notification, ...prev]);
    if (!notification.isRead) {
      setUnreadCount((prev) => prev + 1);
    }
  }, []);

  useSSE(handleSSENotification);

  const markAsRead = useCallback(async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      console.warn("Failed to mark notification as read");
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await api.post("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      console.warn("Failed to mark all notifications as read");
    }
  }, []);

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, refresh: fetchNotifications };
}
