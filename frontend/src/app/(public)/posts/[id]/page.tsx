import { notFound } from "next/navigation";
import { getServerPostById } from "@/services/postServerService";

export const dynamic = "force-dynamic";

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PostDetailPage({
  params,
}: PostDetailPageProps) {
  const { id } = await params;

  const result = await getServerPostById(id);

  if (!result.success) {
    if (
      result.code === "NOT_FOUND" ||
      result.code === "VALIDATION_ERROR"
    ) {
      notFound();
    }

    throw new Error("Không thể tải chi tiết bài đăng.");
  }

  const post = result.data;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-20">
      <h1 className="font-heading text-3xl font-extrabold text-text">
        {post.title}
      </h1>

      <p className="mt-4 whitespace-pre-wrap font-sans text-text">
        {post.description}
      </p>
    </section>
  );
}