import { commentProxy } from "@/lib/commentProxy";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

async function handler(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const { path } = await context.params;

  return commentProxy(request, path);
}

export const GET = handler;
export const PATCH = handler;
export const DELETE = handler;