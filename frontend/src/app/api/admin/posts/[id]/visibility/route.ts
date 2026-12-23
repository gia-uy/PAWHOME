import { adminContentProxy } from "@/lib/adminContentProxy";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/posts/[id]/visibility">
) {
  const { id } = await context.params;

  return adminContentProxy(
    request,
    "posts",
    id,
    true
  );
}