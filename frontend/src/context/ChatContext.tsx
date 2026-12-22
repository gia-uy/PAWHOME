"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/context/AuthContext";
import { getUnreadCount } from "@/services/chatService";

type ChatState = { socket: Socket | null; unreadCount: number; refreshUnread(): Promise<void> };
const ChatContext = createContext<ChatState | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, accessToken, refreshSession } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) return;
    const result = await getUnreadCount();
    if (result.success) setUnreadCount(result.data.unreadCount);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) { void Promise.resolve().then(() => setUnreadCount(0)); return; }
    let active = true;
    void Promise.resolve().then(async () => {
      const result = await getUnreadCount();
      if (active && result.success) setUnreadCount(result.data.unreadCount);
    });
    return () => { active = false; };
  }, [isAuthenticated]);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!accessToken || !url) return;
    let active = true;
    const connection = io(url, { autoConnect: false, auth: { token: accessToken }, withCredentials: false });
    connection.on("unread_count_updated", (payload: { unreadCount?: unknown }) => {
      if (typeof payload?.unreadCount === "number" && payload.unreadCount >= 0) setUnreadCount(payload.unreadCount);
    });
    connection.on("connect", () => { void getUnreadCount().then((result) => { if (result.success) setUnreadCount(result.data.unreadCount); }); });
    connection.on("disconnect", (reason) => {
      if (reason === "io server disconnect") void refreshSession().then((result) => {
        if (result.success) { connection.auth = { token: result.data.accessToken }; connection.connect(); }
      });
    });
    void Promise.resolve().then(() => { if (active) { setSocket(connection); connection.connect(); } });
    return () => { active = false; connection.removeAllListeners(); connection.disconnect(); void Promise.resolve().then(() => setSocket((current) => current === connection ? null : current)); };
  }, [accessToken, refreshSession]);

  const value = useMemo(() => ({ socket, unreadCount, refreshUnread }), [socket, unreadCount, refreshUnread]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatState(): ChatState {
  const value = useContext(ChatContext);
  if (!value) throw new Error("ChatProvider chưa được gắn.");
  return value;
}
