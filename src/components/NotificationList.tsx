"use client";

import { useEffect, useState, useTransition } from "react";
import { getNotifications, markNotificationsAsRead } from "@/lib/actions";
import { useSocket } from "@/lib/socket-client";

type NotificationItem = {
  id: string;
  recipientId: string;
  type: string;
  title: string;
  message: string;
  data?: string | null;
  read: boolean;
  createdAt: Date;
};

export function NotificationList({ userId }: { userId: string }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, startLoading] = useTransition();

  useSocket(userId, (payload) => {
    setItems((current) => [
      {
        id: payload.id,
        recipientId: payload.id,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        data: payload.data,
        read: false,
        createdAt: new Date(payload.createdAt),
      },
      ...current,
    ]);
  });

  useEffect(() => {
    startLoading(async () => {
      const list = await getNotifications();
      setItems(list);
    });
  }, []);

  const markRead = async (recipientId: string) => {
    await markNotificationsAsRead([recipientId]);
    setItems((current) =>
      current.map((n) => (n.recipientId === recipientId ? { ...n, read: true } : n))
    );
  };

  return (
    <div className="space-y-2">
      {items.length === 0 && !loading && (
        <p className="text-sm text-zinc-500">Belum ada notifikasi.</p>
      )}
      {items.map((n) => (
        <div
          key={n.recipientId}
          className={`rounded-lg border p-4 ${n.read ? "bg-white dark:bg-zinc-900" : "bg-zinc-50 dark:bg-zinc-800"}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium">{n.title}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-300">{n.message}</p>
              <p className="mt-1 text-xs text-zinc-400">{new Date(n.createdAt).toLocaleString("id-ID")}</p>
            </div>
            {!n.read && (
              <button
                type="button"
                onClick={() => markRead(n.recipientId)}
                className="shrink-0 text-xs text-blue-600 hover:underline"
              >
                Tandai baca
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
