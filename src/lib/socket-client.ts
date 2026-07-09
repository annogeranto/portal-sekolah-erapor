"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

type NotificationPayload = {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: string | null;
  read: boolean;
  createdAt: string | Date;
};

export function useSocket(userId: string | null, onNotification?: (n: NotificationPayload) => void) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!userId) return;

    const socket = io({
      query: { userId },
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", userId);
    });

    socket.on("notification:new", (payload: NotificationPayload) => {
      onNotification?.(payload);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId, onNotification]);
}
