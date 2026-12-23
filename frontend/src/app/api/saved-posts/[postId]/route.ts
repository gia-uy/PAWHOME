import { savedPostProxy } from "@/lib/savedPostProxy";

type RouteContext = {
  params: Promise<{
    postId: string;
  }>;
};

export async function GET(
  request: Request,
  context: RouteContext,
) {
  const { postId } = await context.params;

  return savedPostProxy(request, postId);
}

export async function POST(
  request: Request,
  context: RouteContext,
) {
  const { postId } = await context.params;

  return savedPostProxy(request, postId);
}

export async function DELETE(
  request: Request,
  context: RouteContext,
) {
  const { postId } = await context.params;

  return savedPostProxy(request, postId);
}