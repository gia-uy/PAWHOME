import { conversationProxy } from "@/lib/conversationProxy";

export const GET = (request: Request) => conversationProxy(request, []);
export const POST = (request: Request) => conversationProxy(request, []);
