import { adminReportProxy } from "@/lib/adminReportProxy";

export const GET = (request: Request) => adminReportProxy(request);
