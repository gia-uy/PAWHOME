import { uploadProxy } from "@/lib/uploadProxy";
export const GET = (request: Request, context: RouteContext<"/api/uploads/[id]/access">) => context.params.then(({ id }) => uploadProxy(request, [id, "access"]));
