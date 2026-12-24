import { reportProxy } from "@/lib/reportProxy";

export const GET = (request: Request) => reportProxy(request, ["mine"]);
