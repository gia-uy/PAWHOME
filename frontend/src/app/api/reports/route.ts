import { reportProxy } from "@/lib/reportProxy";

export const POST = (request: Request) => reportProxy(request, []);
