"use client";

import { useEffect, useState, useTransition } from "react";
import { Bell } from "lucide-react";
import { useSocket } from "@/lib/socket-client";
import { getNotifications, markNotificationsAsRead } from "@/lib/actions";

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

export function NotificationBell({ userId, initialCount }: { userId: string; initialCount: number }) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [, startTransition] = useTransition();

  useSocket(userId, (payload) => {
    setCount((c) => c + 1);
    setNotifications((items) => [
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
      ...items,
    ]);
  });

  useEffect(() => {
    if (open) {
      startTransition(async () => {
        const list = await getNotifications();
        setNotifications(list);
      });
    }
  }, [open]);

  const markRead = async (recipientId: string) => {
    await markNotificationsAsRead([recipientId]);
    setNotifications((items) =>
      items.map((n) => (n.recipientId === recipientId ? { ...n, read: true } : n))
    );
    setCount((c) => Math.max(0, c - 1));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-md border p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        aria-label="Notifikasi"
      >
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <span className="absolute right-0 top-0 -translate-y-1/2 translate-x-1/2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-72 rounded-lg border bg-white p-2 shadow-md dark:bg-zinc-900">
          {notifications.length === 0 ? (
            <p className="px-2 py-4 text-center text-sm text-zinc-500">Tidak ada notifikasi</p>
          ) : (
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n.recipientId}
                  className={`rounded-md px-2 py-2 text-sm ${n.read ? "text-zinc-500" : "bg-zinc-50 font-medium dark:bg-zinc-800"}`}
                >
                  <p>{n.title}</p>
                  <p className="text-xs text-zinc-500">{n.message}</p>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.recipientId)}
                      className="mt-1 text-xs text-blue-600 hover:underline"
                    >
                      Tandai sudah dibaca
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
