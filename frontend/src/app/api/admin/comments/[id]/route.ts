import { adminContentProxy } from "@/lib/adminContentProxy";

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/comments/[id]">
) {
  const { id } = await context.params;

  return adminContentProxy(
    request,
    "comments",
    id
  );
}