import { adminUserProxy } from "@/lib/adminUserProxy";

export const PATCH = (request: Request, context: RouteContext<"/api/admin/users/[id]/lock">) =>
  context.params.then(({ id }) => adminUserProxy(request, id, true));
