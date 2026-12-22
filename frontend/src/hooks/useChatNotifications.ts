"use client";

import { useChatState } from "@/context/ChatContext";

export function useChatNotifications(): { unreadCount: number } {
  const { unreadCount } = useChatState();
  return { unreadCount };
}
