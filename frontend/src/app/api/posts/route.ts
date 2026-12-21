import { postProxy } from "@/lib/postProxy";

export const GET = (request: Request) => postProxy(request, []);
export const POST = (request: Request) => postProxy(request, []);
