import { postProxy } from "@/lib/postProxy";

type Context = { params: Promise<{ path: string[] }> };
const forward = async (request: Request, context: Context) => postProxy(request, (await context.params).path);
export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
