import { conversationProxy } from "@/lib/conversationProxy";

type Context = { params: Promise<{ path: string[] }> };
const forward = async (request: Request, context: Context) => conversationProxy(request, (await context.params).path);
export const GET = forward;
export const POST = forward;
export const PATCH = forward;
