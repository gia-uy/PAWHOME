"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Avatar, Button } from "@/components/ui";
import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { useAuth } from "@/context/AuthContext";
import { getConversation, getConversations, getMessages, getUnreadCount, markConversationRead, sendImageMessage, sendTextMessage } from "@/services/chatService";
import type { ConversationDto, MessageDto } from "@/types/remaining";
import { useChatState } from "@/context/ChatContext";
import { chatImageAdapter } from "@/services/chatImageAdapter";
import { ChatImage } from "./ChatImage";

const mergeUnique = (old: MessageDto[], incoming: MessageDto[]) => {
  const map = new Map<string, MessageDto>();
  for (const item of [...old, ...incoming]) map.set(item._id, item);
  return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id));
};

export function MessagesRest({ initialConversationId }: { initialConversationId?: string }) {
  const auth = useAuth();
  const chatState = useChatState();
  const router = useRouter();
  const [items, setItems] = useState<ConversationDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [draft, setDraft] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [nextBeforeId, setNextBeforeId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMoreChats, setHasMoreChats] = useState(false);
  const [unread, setUnread] = useState(0);
  const retryId = useRef<string | null>(null);
  const pendingImageId = useRef<string | null>(null);
  const inFlight = useRef(false);
  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  async function chooseImage(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024) { setError("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB."); return; }
    if (pendingImageId.current) void chatImageAdapter.deletePending(pendingImageId.current);
    pendingImageId.current = null; retryId.current = null;
    setImageFile(file); setImagePreview(URL.createObjectURL(file)); setDraft(""); setError("");
  }

  const loadList = useCallback(async (index: number) => {
    const result = await getConversations(index);
    if (!result.success) { setError(result.message); setLoading(false); return; }
    setItems((old) => index === 1 ? result.data.items : [...old, ...result.data.items.filter((item) => !old.some((prior) => prior._id === item._id))]);
    setPage(index);
    setHasMoreChats(index < result.data.totalPages);
    setSelectedId((current) => current ?? initialConversationId ?? result.data.items[0]?._id ?? null);
    setLoading(false);
  }, [initialConversationId]);

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    void Promise.resolve().then(() => loadList(1));
    void getUnreadCount().then((result) => { if (result.success) setUnread(result.data.unreadCount); });
  }, [auth.isAuthenticated, loadList]);

  useEffect(() => {
    if (!auth.isAuthenticated || !selectedId) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) { setHistoryLoading(true); setMessages([]); setError(""); }
      return Promise.all([getConversation(selectedId), getMessages(selectedId)]);
    }).then(([detail, history]) => {
      if (!active) return;
      if (!detail.success) setError(detail.message);
      else setItems((old) => old.some((item) => item._id === detail.data._id) ? old.map((item) => item._id === detail.data._id ? detail.data : item) : [detail.data, ...old]);
      if (!history.success) setError(history.message);
      else {
        setMessages(history.data.items); setNextBeforeId(history.data.nextBeforeId); setHasMore(history.data.hasMore);
        const lastIncoming = [...history.data.items].reverse().find((item) => item.senderId !== auth.user?._id && !item.readAt);
        if (lastIncoming && document.visibilityState === "visible") void markConversationRead(selectedId, lastIncoming._id).then((read) => {
          if (!active || !read.success) return;
          setUnread(read.data.totalUnreadCount);
          setItems((old) => old.map((item) => item._id === selectedId ? { ...item, unreadCount: read.data.unreadCount } : item));
        });
      }
      setHistoryLoading(false);
    });
    return () => { active = false; };
  }, [auth.isAuthenticated, auth.user?._id, selectedId]);

  useEffect(() => {
    const socket = chatState.socket;
    if (!socket || !selectedId || !auth.user) return;
    let active = true;
    const join = () => socket.emit("join_conversation", { conversationId: selectedId }, (ack: { success: boolean; message?: string }) => {
      if (active && !ack?.success) setError(ack?.message ?? "Không thể tham gia cuộc trò chuyện.");
    });
    const onMessage = (message: MessageDto) => {
      if (message.conversationId !== selectedId) return;
      setMessages((old) => mergeUnique(old, [message]));
      if (message.senderId !== auth.user?._id && document.visibilityState === "visible") void markConversationRead(selectedId, message._id).then((result) => {
        if (result.success) setUnread(result.data.totalUnreadCount);
      });
    };
    const onRead = (payload: { conversationId: string; lastReadMessageId: string; readerId: string; readAt: string }) => {
      if (payload.conversationId !== selectedId || payload.readerId === auth.user?._id) return;
      setMessages((old) => {
        const anchor = old.find((item) => item._id === payload.lastReadMessageId);
        if (!anchor) return old;
        return old.map((item) => item.senderId === auth.user?._id && !item.readAt && (item.createdAt < anchor.createdAt || item.createdAt === anchor.createdAt && item._id <= anchor._id) ? { ...item, readAt: payload.readAt } : item);
      });
    };
    const onConversation = (item: ConversationDto) => setItems((old) => old.some((prior) => prior._id === item._id) ? old.map((prior) => prior._id === item._id ? item : prior) : [item, ...old]);
    const onUnread = (payload: { unreadCount: number }) => { if (Number.isInteger(payload?.unreadCount)) setUnread(payload.unreadCount); };
    const onConnect = () => { join(); void getMessages(selectedId).then((result) => { if (active && result.success) setMessages((old) => mergeUnique(old, result.data.items)); }); void loadList(1); };
    socket.on("connect", onConnect);
    socket.on("receive_message", onMessage);
    socket.on("message_read", onRead);
    socket.on("conversation_updated", onConversation);
    socket.on("unread_count_updated", onUnread);
    if (socket.connected) join();
    return () => { active = false; socket.emit("leave_conversation", { conversationId: selectedId }); socket.off("connect", onConnect); socket.off("receive_message", onMessage); socket.off("message_read", onRead); socket.off("conversation_updated", onConversation); socket.off("unread_count_updated", onUnread); };
  }, [chatState.socket, selectedId, auth.user, loadList]);

  async function older() {
    if (!selectedId || !nextBeforeId || historyLoading) return;
    setHistoryLoading(true);
    const result = await getMessages(selectedId, nextBeforeId);
    if (result.success) { setMessages((old) => mergeUnique(old, result.data.items)); setNextBeforeId(result.data.nextBeforeId); setHasMore(result.data.hasMore); }
    else setError(result.message);
    setHistoryLoading(false);
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedId || (!draft.trim() && !imageFile) || inFlight.current) return;
    inFlight.current = true; setSending(true); setError("");
    const clientMessageId = retryId.current ?? crypto.randomUUID();
    retryId.current = clientMessageId;
    let result;
    if (imageFile) {
      if (!pendingImageId.current) {
        const uploaded = await chatImageAdapter.upload(imageFile);
        if (!uploaded.success) { setError(uploaded.message); setSending(false); inFlight.current = false; return; }
        pendingImageId.current = uploaded.data.imageId;
      }
      result = await sendImageMessage(selectedId, pendingImageId.current, clientMessageId);
    } else result = await sendTextMessage(selectedId, draft.trim(), clientMessageId);
    if (result.success) {
      setMessages((old) => mergeUnique(old, [result.data]));
      setDraft(""); setImageFile(null); setImagePreview(null); pendingImageId.current = null; retryId.current = null;
      setItems((old) => old.map((item) => item._id === selectedId ? { ...item, lastMessage: result.data, lastMessageAt: result.data.createdAt } : item));
    } else setError(result.message);
    setSending(false); inFlight.current = false;
  }

  const selected = items.find((item) => item._id === selectedId);
  return <AuthenticatedMainLayout><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <h1 className="mb-5 font-heading text-3xl font-bold">Tin nhắn</h1>
    {auth.isLoading ? <p role="status">Đang kiểm tra đăng nhập…</p> : !auth.isAuthenticated ? <p>Bạn cần <Link className="font-bold text-primary-dark underline" href="/login?returnTo=%2Fmessages">đăng nhập</Link> để xem tin nhắn.</p> : loading ? <p role="status">Đang tải cuộc trò chuyện…</p> : <div className="grid gap-4 md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)_240px]">
      <section aria-label="Danh sách cuộc trò chuyện" className="min-w-0 rounded-card border border-border bg-white"><div className="border-b border-border p-4 font-bold">Cuộc trò chuyện · {unread} chưa đọc</div>
        {items.length === 0 ? <p className="p-4 text-text-muted">Chưa có cuộc trò chuyện nào.</p> : <ul>{items.map((item) => <li key={item._id}><button type="button" className={`flex w-full items-center gap-3 border-b border-border p-4 text-left hover:bg-primary-soft ${selectedId === item._id ? "bg-primary-soft" : ""}`} onClick={() => { setSelectedId(item._id); router.push(`/messages/${item._id}`); }}><Avatar name={item.otherUser.name} src={item.otherUser.avatarUrl} /><span className="min-w-0 flex-1"><span className="block truncate font-bold">{item.otherUser.name}</span><span className="block truncate text-sm text-text-muted">{item.lastMessage?.content ?? item.post?.title ?? "Chưa có tin nhắn"}</span></span>{item.unreadCount > 0 && <span className="rounded-full bg-primary-dark px-2 text-xs text-white">{item.unreadCount}</span>}</button></li>)}</ul>}
        {hasMoreChats && <button type="button" className="p-4 font-bold text-primary-dark underline" onClick={() => void loadList(page + 1)}>Tải thêm cuộc trò chuyện</button>}
      </section>
      <section aria-label="Nội dung trò chuyện" className="flex min-h-[520px] min-w-0 flex-col rounded-card border border-border bg-white">{selected ? <><div className="border-b border-border p-4"><h2 className="font-heading text-xl font-bold">{selected.otherUser.name}</h2><p className="text-sm text-text-muted">{selected.post?.title ?? "Bài đăng không còn công khai"}</p></div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">{hasMore && <button type="button" className="font-bold text-primary-dark underline" onClick={() => void older()} disabled={historyLoading}>Tải tin nhắn cũ</button>}{historyLoading && <p role="status">Đang tải tin nhắn…</p>}{messages.length === 0 && !historyLoading && <p className="text-text-muted">Chưa có tin nhắn.</p>}{messages.map((item) => <div key={item._id} className={`max-w-[85%] rounded-card p-3 ${item.senderId === auth.user?._id ? "ml-auto bg-primary-dark text-white" : "bg-background"}`}>{item.type === "text" ? item.content : item.imageId ? <ChatImage imageId={item.imageId} /> : "Ảnh đính kèm"}</div>)}</div>
        {!selected.canSend && <p className="px-4 text-sm text-danger">Cuộc trò chuyện hiện không thể gửi tin nhắn.</p>}
        <form className="space-y-3 border-t border-border p-4" onSubmit={(event) => { void send(event); }}>{imagePreview && <div className="flex items-center gap-3"><Image src={imagePreview} alt="Xem trước ảnh sắp gửi" width={80} height={80} unoptimized className="h-20 w-20 rounded-card object-cover" /><button type="button" className="font-bold text-primary-dark underline" disabled={sending} onClick={() => { if (pendingImageId.current) void chatImageAdapter.deletePending(pendingImageId.current); pendingImageId.current = null; retryId.current = null; setImageFile(null); setImagePreview(null); }}>Bỏ ảnh</button></div>}<div className="flex gap-2"><label className="cursor-pointer rounded-button border border-border px-3 py-2 font-bold focus-within:ring-2 focus-within:ring-primary">Ảnh<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!selected.canSend || sending} onChange={(event) => { void chooseImage(event.target.files?.[0]); event.target.value = ""; }} /></label><input className="min-w-0 flex-1 rounded-input border border-border px-3 focus-visible:outline-2 focus-visible:outline-primary" aria-label="Nhập tin nhắn" maxLength={2000} value={draft} disabled={!selected.canSend || sending || !!imageFile} onChange={(event) => { setDraft(event.target.value); retryId.current = null; }} /><Button type="submit" disabled={(!draft.trim() && !imageFile) || !selected.canSend} isLoading={sending}>Gửi</Button></div></form></> : <p className="m-auto p-5 text-text-muted">{initialConversationId ? "Không tìm thấy hoặc không có quyền xem cuộc trò chuyện này." : "Chọn cuộc trò chuyện để xem tin nhắn."}</p>}</section>
      <aside className="hidden rounded-card border border-border bg-white p-5 lg:block"><h2 className="font-heading text-xl font-bold">Bài đăng liên quan</h2>{selected && <><p className="mt-3">{selected.post?.title ?? "Bài đăng không còn công khai"}</p><Link className="mt-4 inline-block font-bold text-primary-dark underline" href={`/posts/${selected.postId}`}>Xem bài đăng</Link></>}</aside>
    </div>}
    {error && <p role="alert" className="mt-4 rounded-card border border-danger p-4 text-danger">{error} <button type="button" className="font-bold underline" onClick={() => { setError(""); void loadList(1); }}>Thử lại</button></p>}
  </div></AuthenticatedMainLayout>;
}
