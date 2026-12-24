import { adminUserProxy } from "@/lib/adminUserProxy";

export const DELETE = (request: Request, context: RouteContext<"/api/admin/users/[id]">) =>
  context.params.then(({ id }) => adminUserProxy(request, id));
