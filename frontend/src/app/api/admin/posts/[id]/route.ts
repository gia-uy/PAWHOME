import { adminContentProxy } from "@/lib/adminContentProxy";

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/posts/[id]">
) {
  const { id } = await context.params;

  return adminContentProxy(
    request,
    "posts",
    id
  );
}