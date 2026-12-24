import { adminUserProxy } from "@/lib/adminUserProxy";

export const GET = (request: Request) => adminUserProxy(request);
