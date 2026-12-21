import { uploadProxy } from "@/lib/uploadProxy";
export const DELETE = (request: Request, context: RouteContext<"/api/uploads/[id]">) => context.params.then(({ id }) => uploadProxy(request, [id]));
