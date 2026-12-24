import Link from "next/link";
import { notFound } from "next/navigation";

import { PostDetailView } from "@/components/posts/PostDetailView";

import {
  PostMatchingSection,
} from "@/components/posts/PostMatchingSection";

import { mockPosts } from "@/mocks/posts.mock";

import type {
  ApiResponse,
  PostMatchesResult,
  PostMatchDto,
} from "@/types/post";

export const dynamic = "force-dynamic";

const scenarios = [
  {
    value: "lost",
    label: "Thất lạc → Tìm chủ",
  },
  {
    value: "found",
    label: "Tìm chủ → Thất lạc",
  },
  {
    value: "completed",
    label: "Bài đã hoàn thành",
  },
  {
    value: "empty",
    label: "Không có kết quả",
  },
  {
    value: "error",
    label: "Lỗi API",
  },
  {
    value: "adoption",
    label: "Bài nhận nuôi",
  },
];

interface MatchingPreviewPageProps {
  searchParams: Promise<{
    mode?: string;
  }>;
}

export default async function MatchingPreviewPage({
  searchParams,
}: MatchingPreviewPageProps) {
  // Không cho truy cập preview trên production.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const { mode = "lost" } = await searchParams;

  const lost = mockPosts.find(
    (post) =>
      post._id === "300000000000000000000001"
  );

  const found = mockPosts.find(
    (post) =>
      post._id === "300000000000000000000002"
  );

  const adoption = mockPosts.find(
    (post) =>
      post._id === "300000000000000000000003"
  );

  const grayCat = mockPosts.find(
    (post) =>
      post._id === "300000000000000000000005"
  );

  if (!lost || !found || !adoption || !grayCat) {
    throw new Error(
      "Thiếu dữ liệu fixture kiểm thử matching."
    );
  }

  // Dữ liệu kiểm thử giao diện.
  // Các điểm được xác định theo quy tắc đã chốt.
  const lostMatches: PostMatchDto[] = [
    {
      post: found,
      matchScore: 100,
    },
    {
      post: {
        ...found,
        _id: "3000000000000000000000b1",
        title: "Nhặt được mèo vàng trắng tại Gò Vấp",
        area: grayCat.area,
      },
      matchScore: 90,
    },
    {
      post: {
        ...found,
        _id: "3000000000000000000000b2",
        title: "Tìm chủ cho mèo có lông vàng",
        colors: ["yellow"],
      },
      matchScore: 85,
    },
    {
      post: {
        ...found,
        _id: "3000000000000000000000b3",
        title: "Nhặt được mèo tại Gò Vấp",
        colors: ["white"],
        area: grayCat.area,
      },
      matchScore: 75,
    },
    {
      post: grayCat,
      matchScore: 60,
    },
  ];

  const post =
    mode === "found"
      ? found
      : mode === "adoption"
        ? adoption
        : mode === "completed"
          ? {
              ...lost,
              status: "completed" as const,
            }
          : lost;

  const result: ApiResponse<PostMatchesResult> =
    mode === "error"
      ? {
          success: false,
          data: null,
          code: "INTERNAL_ERROR",
          message: "Không thể tải gợi ý.",
        }
      : {
          success: true,
          data: {
            items:
              mode === "empty" ||
              mode === "adoption"
                ? []
                : mode === "found"
                  ? [
                      {
                        post: lost,
                        matchScore: 100,
                      },
                    ]
                  : lostMatches,
          },
          message: "Thành công",
        };

  return (
    <>
      {/* Điều khiển chỉ dành cho kiểm thử */}
      <section
        className="mx-auto max-w-6xl
          space-y-4 px-4 pt-6 sm:px-6"
      >
        <div
          className="space-y-3 rounded-card
            border border-border bg-cream p-4"
        >
          <h1 className="font-bold text-text">
            Pet Matching — Development Preview
          </h1>

          <p className="text-sm text-text-muted">
            Dữ liệu giả lập, không sử dụng
            MongoDB hoặc API production.
          </p>

          <div className="flex flex-wrap gap-2">
            {scenarios.map((scenario) => (
              <Link
                key={scenario.value}
                href={`/matching-preview?mode=${scenario.value}`}
                className={`rounded-button border
                  px-4 py-2 text-sm font-semibold ${
                    mode === scenario.value
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-card text-text"
                  }`}
              >
                {scenario.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Sử dụng đúng component chi tiết thật */}
      <PostDetailView
        post={post}
        matching={
          <PostMatchingSection
            sourceType={post.type}
            result={result}
          />
        }
      >
        {/* Minh họa vị trí bình luận */}
        <section
          className="rounded-card border
            border-border bg-card p-6"
        >
          <h2 className="font-heading text-xl font-bold">
            Bình luận ({post.commentCount})
          </h2>
        </section>
      </PostDetailView>
    </>
  );
}