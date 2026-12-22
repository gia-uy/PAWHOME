"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, CalendarDays, ImagePlus, MapPin, PawPrint, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, Button } from "@/components/ui";
import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { useAuth } from "@/context/AuthContext";
import { getConversation, getConversations, getMessages, getUnreadCount, markConversationRead, sendImageMessage, sendTextMessage } from "@/services/chatService";
import type { ConversationDto, MessageDto } from "@/types/remaining";
import { useChatState } from "@/context/ChatContext";
import { chatImageAdapter } from "@/services/chatImageAdapter";
import { ChatImage } from "./ChatImage";
import { ReportButton } from "@/components/reports/ReportButton";
import styles from "./MessagesRest.module.css";
import { getApi } from "@/lib/apiClient";
import { provinces } from "@/lib/locations";

type ChatPostDetails = {
  _id: string;
  petName: string | null;
  species: string;
  customSpecies: string | null;
  breed: string | null;
  gender: string;
  ageMonths: number | null;
  city: string;
  area: string;
  eventDate: string | null;
  images: { url: string }[];
};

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
  const [searchQuery, setSearchQuery] = useState("");
  const [postDetails, setPostDetails] = useState<ChatPostDetails | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [draft, setDraft] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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

  const selectedPost = items.find((item) => item._id === selectedId)?.post;
  const publicPostId = selectedPost && !selectedPost.isHidden && !selectedPost.deletedAt ? selectedPost._id : null;
  useEffect(() => {
    if (!publicPostId) return;
    let active = true;
    void getApi<ChatPostDetails>(`/posts/${encodeURIComponent(publicPostId)}`).then((result) => {
      if (active) setPostDetails(result.success ? result.data : null);
    });
    return () => { active = false; };
  }, [publicPostId]);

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

  async function refreshConversation() {
    if (!selectedId || refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      const [detail, history, count] = await Promise.all([
        getConversation(selectedId), getMessages(selectedId), getUnreadCount(),
      ]);
      if (!detail.success) setError(detail.message);
      else setItems((old) => old.map((item) => item._id === selectedId ? detail.data : item));
      if (!history.success) setError(history.message);
      else {
        setMessages((old) => mergeUnique(old, history.data.items));
        setNextBeforeId(history.data.nextBeforeId);
        setHasMore(history.data.hasMore);
      }
      if (count.success) setUnread(count.data.unreadCount);
      await loadList(1);
    } finally {
      setRefreshing(false);
    }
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
  const displayedDetails = postDetails?._id === selected?.postId ? postDetails : null;
  const province = provinces.find((item) => item.code === displayedDetails?.city);
  const area = province?.wards.find((item) => item.code === displayedDetails?.area);
  const searchTerm = searchQuery.trim().toLocaleLowerCase("vi-VN");
  const visibleItems = searchTerm ? items.filter((item) =>
    item.otherUser.name.toLocaleLowerCase("vi-VN").includes(searchTerm) ||
    item.post?.title.toLocaleLowerCase("vi-VN").includes(searchTerm)
  ) : items;
  return <AuthenticatedMainLayout><div className="mx-auto w-full px-4 pb-0 pt-4 sm:px-6 lg:px-8" style={{ maxWidth: 1504 }}>
    {auth.isLoading ? <p role="status">Đang kiểm tra đăng nhập…</p> : !auth.isAuthenticated ? <p>Bạn cần <Link className="font-bold text-primary-dark underline" href="/login?returnTo=%2Fmessages">đăng nhập</Link> để xem tin nhắn.</p> : loading ? <p role="status">Đang tải cuộc trò chuyện…</p> : <div className={styles.columns}>
      <section aria-label="Danh sách cuộc trò chuyện" className="min-w-0 rounded-card border border-border bg-white"><div className="flex items-center justify-between gap-2 border-b border-border p-4"><h1 className="font-heading text-2xl font-bold">Tin nhắn</h1><span className="shrink-0 rounded-full bg-primary-soft px-2 py-1 text-xs font-bold text-primary-dark">{unread} chưa đọc</span></div>
        <div className="p-3"><input type="search" aria-label="Tìm cuộc trò chuyện" placeholder="Tìm cuộc trò chuyện..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-full rounded-input border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-primary" /></div>
        {items.length === 0 ? <p className="p-4 text-text-muted">Chưa có cuộc trò chuyện nào.</p> : visibleItems.length === 0 ? <p className="p-4 text-sm text-text-muted">Không tìm thấy cuộc trò chuyện phù hợp.</p> : <ul className="space-y-1 p-2">{visibleItems.map((item) => <li key={item._id}><button type="button" aria-current={selectedId === item._id ? "true" : undefined} className={`flex w-full items-start gap-3 rounded-card p-3 text-left transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary ${selectedId === item._id ? "bg-primary-soft" : ""}`} onClick={() => { setSelectedId(item._id); router.push(`/messages/${item._id}`); }}><Avatar name={item.otherUser.name} src={item.otherUser.avatarUrl} /><span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-1"><span className={`truncate text-sm ${item.unreadCount ? "font-extrabold text-text" : "font-bold text-text"}`}>{item.otherUser.name}</span><span className="shrink-0 text-[11px] text-text-muted">{item.lastMessageAt && new Date(item.lastMessageAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span></span><span className="block truncate text-xs font-semibold text-primary-dark">{item.post?.title ?? "Bài đăng không còn công khai"}</span><span className={`block truncate text-xs ${item.unreadCount ? "font-bold text-text" : "text-text-muted"}`}>{item.lastMessage ? `${item.lastMessage.senderId === auth.user?._id ? "Bạn: " : ""}${item.lastMessage.type === "image" ? "Ảnh" : item.lastMessage.content ?? ""}` : "Chưa có tin nhắn"}</span></span>{item.unreadCount > 0 && <span className="mt-7 rounded-full bg-primary-dark px-2 text-xs font-bold text-white">{item.unreadCount}</span>}</button></li>)}</ul>}
        {hasMoreChats && <button type="button" className="p-4 font-bold text-primary-dark underline" onClick={() => void loadList(page + 1)}>Tải thêm cuộc trò chuyện</button>}
      </section>
      <section aria-label="Nội dung trò chuyện" className="flex h-[min(840px,calc(100dvh-100px))] min-h-[620px] min-w-0 flex-col overflow-hidden rounded-card border border-border bg-white">{selected ? <><div className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-4"><div className="flex min-w-0 items-center gap-3"><Avatar name={selected.otherUser.name} src={selected.otherUser.avatarUrl} /><div className="min-w-0"><h2 className="truncate font-heading text-xl font-bold">{selected.otherUser.name}</h2><p className="truncate text-sm text-text-muted">{selected.post?.title ?? "Bài đăng không còn công khai"}</p></div></div><div className="flex shrink-0 gap-1"><button type="button" title="Làm mới cuộc trò chuyện" aria-label="Làm mới cuộc trò chuyện" onClick={() => void refreshConversation()} disabled={refreshing} className="rounded-full p-2 text-text hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><RefreshCw size={18} className={refreshing ? "animate-spin" : ""} /></button>{selected.post && !selected.post.isHidden && !selected.post.deletedAt && selected.post.authorId !== auth.user?._id && <ReportButton key={selected.postId} postId={selected.postId} iconOnly />}{selected.post && !selected.post.isHidden && !selected.post.deletedAt && <Link href={`/posts/${selected.postId}`} title="Xem bài đăng" aria-label="Xem bài đăng" className="rounded-full p-2 text-text hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary"><ArrowUpRight size={18} /></Link>}</div></div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5" aria-live="polite">{hasMore && <button type="button" className="font-bold text-primary-dark underline" onClick={() => void older()} disabled={historyLoading}>Tải tin nhắn cũ</button>}{historyLoading && <p role="status">Đang tải tin nhắn…</p>}{messages.length === 0 && !historyLoading && <p className="text-text-muted">Chưa có tin nhắn.</p>}{messages.map((item) => { const mine = item.senderId === auth.user?._id; return <div key={item._id} className={`flex items-start gap-2 ${mine ? "justify-end" : "justify-start"}`}>{!mine && <div className="mt-1"><Avatar name={selected.otherUser.name} src={selected.otherUser.avatarUrl} size="sm" /></div>}<div className="max-w-[85%] min-w-0 sm:max-w-[75%]"><div className={`break-words rounded-2xl px-4 py-3 text-[15px] leading-6 shadow-sm ${mine ? "rounded-br-sm bg-primary-dark text-white" : "rounded-tl-sm border border-border bg-[#FFFEF8] text-text"}`}>{item.type === "text" ? item.content : item.imageId ? <ChatImage imageId={item.imageId} /> : "Ảnh đính kèm"}</div><p className={`mt-1 text-xs text-text-muted ${mine ? "text-right" : "text-left"}`}>{new Date(item.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}{mine && item.readAt ? " · Đã xem" : ""}</p></div></div>; })}</div>
        {!selected.canSend ? <div role="status" className="shrink-0 border-t border-border bg-secondary-soft px-4 py-5 text-center"><p className="mx-auto max-w-xl font-heading text-base font-bold text-danger sm:text-lg">Cuộc trò chuyện hiện không thể gửi tin nhắn.</p></div> :
        <form className="shrink-0 space-y-3 border-t border-border bg-white p-4" onSubmit={(event) => { void send(event); }}>{imagePreview && <div className="flex items-center gap-3"><Image src={imagePreview} alt="Xem trước ảnh sắp gửi" width={80} height={80} unoptimized className="h-20 w-20 rounded-card object-cover" /><button type="button" className="font-bold text-primary-dark underline" disabled={sending} onClick={() => { if (pendingImageId.current) void chatImageAdapter.deletePending(pendingImageId.current); pendingImageId.current = null; retryId.current = null; setImageFile(null); setImagePreview(null); }}>Bỏ ảnh</button></div>}<div className="flex gap-2"><label title="Chọn ảnh để gửi" className="flex cursor-pointer items-center justify-center rounded-button border border-border px-3 text-primary-dark hover:bg-primary-soft focus-within:ring-2 focus-within:ring-primary"><ImagePlus size={20} aria-hidden="true" /><span className="sr-only">Chọn ảnh để gửi</span><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Chọn ảnh để gửi" disabled={!selected.canSend || sending} onChange={(event) => { void chooseImage(event.target.files?.[0]); event.target.value = ""; }} /></label><input className="min-w-0 flex-1 rounded-input border border-border bg-background px-3 placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-primary" aria-label="Nhập tin nhắn" placeholder="Nhập tin nhắn..." maxLength={2000} value={draft} disabled={!selected.canSend || sending || !!imageFile} onChange={(event) => { setDraft(event.target.value); retryId.current = null; }} /><Button type="submit" aria-label="Gửi tin nhắn" disabled={(!draft.trim() && !imageFile) || !selected.canSend} isLoading={sending}><Send size={18} aria-hidden="true" /><span className="sr-only">Gửi tin nhắn</span></Button></div></form>}</> : <p className="m-auto p-5 text-text-muted">{initialConversationId ? "Không tìm thấy hoặc không có quyền xem cuộc trò chuyện này." : "Chọn cuộc trò chuyện để xem tin nhắn."}</p>}</section>
      <aside className="hidden min-w-0 rounded-card border border-border bg-white p-4 lg:block"><h2 className="font-heading text-lg font-bold">Thông tin bài đăng</h2>{selected && selected.post && !selected.post.isHidden && !selected.post.deletedAt ? <div className="mt-4 space-y-3">{(displayedDetails?.images[0]?.url ?? selected.post.coverUrl) && <div className="relative aspect-square overflow-hidden rounded-card bg-background"><Image src={displayedDetails?.images[0]?.url ?? selected.post.coverUrl ?? ""} alt={selected.post.title} fill sizes="220px" unoptimized className="object-cover" /></div>}<div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-secondary-soft px-2 py-1 text-danger">{selected.post.type === "lost" ? "Thất lạc" : selected.post.type === "found" ? "Tìm chủ" : "Nhận nuôi"}</span><span className="rounded-full bg-primary-soft px-2 py-1 text-primary-dark">{selected.post.status === "completed" ? "Đã hoàn thành" : selected.post.type === "lost" ? "Đang tìm kiếm" : selected.post.type === "found" ? "Đang tìm chủ" : "Đang nhận nuôi"}</span></div><p className="break-words font-heading text-base font-bold leading-6">{selected.post.title}</p>{displayedDetails && <div className="space-y-2 text-sm text-text-muted"><p className="flex items-start gap-2"><PawPrint size={16} className="mt-0.5 shrink-0 text-primary-dark" aria-hidden="true" /><span>{[displayedDetails.petName, displayedDetails.breed || (displayedDetails.species === "cat" ? "Mèo" : displayedDetails.species === "dog" ? "Chó" : displayedDetails.customSpecies || displayedDetails.species), displayedDetails.gender === "male" ? "Đực" : displayedDetails.gender === "female" ? "Cái" : null, displayedDetails.ageMonths === null ? null : `${displayedDetails.ageMonths} tháng`].filter(Boolean).join(" · ")}</span></p><p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-primary-dark" aria-hidden="true" /><span>{[area?.name, province?.name].filter(Boolean).join(", ") || "Chưa rõ khu vực"}</span></p>{displayedDetails.eventDate && <p className="flex items-start gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0 text-primary-dark" aria-hidden="true" /><span>Ngày xảy ra: {displayedDetails.eventDate.split("-").reverse().join("/")}</span></p>}</div>}<Link className="flex items-center justify-center gap-2 rounded-button bg-primary-dark px-3 py-2 text-center text-sm font-bold text-white hover:bg-primary" href={`/posts/${selected.postId}`}>Xem chi tiết bài <ArrowUpRight size={16} aria-hidden="true" /></Link><div className="rounded-card bg-cream p-3 text-xs leading-5 text-text"><p className="mb-1 flex items-center gap-1 font-bold"><ShieldCheck size={15} aria-hidden="true" /> Mẹo an toàn</p><p>Không chuyển tiền đặt cọc. Đối chiếu ảnh và đặc điểm thú cưng trước khi gặp.</p></div></div> : <p className="mt-4 text-sm text-text-muted">Bài đăng không còn khả dụng.</p>}</aside>
    </div>}
    {error && <p role="alert" className="mt-4 rounded-card border border-danger p-4 text-danger">{error} <button type="button" className="font-bold underline" onClick={() => { setError(""); void loadList(1); }}>Thử lại</button></p>}
  </div></AuthenticatedMainLayout>;
}
