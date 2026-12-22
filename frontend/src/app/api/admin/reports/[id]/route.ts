import { adminReportProxy } from "@/lib/adminReportProxy";

export const GET = (request: Request, context: RouteContext<"/api/admin/reports/[id]">) =>
  context.params.then(({ id }) => adminReportProxy(request, id));
export const PATCH = (request: Request, context: RouteContext<"/api/admin/reports/[id]">) =>
  context.params.then(({ id }) => adminReportProxy(request, id));
export const DELETE = (request: Request, context: RouteContext<"/api/admin/reports/[id]">) =>
  context.params.then(({ id }) => adminReportProxy(request, id));
