import { MessagesRest } from "@/components/chat/MessagesRest";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <MessagesRest initialConversationId={id} />; }
