import Image from "next/image";
import Link from "next/link";

import {
  Sparkles,
  MapPin,
  CalendarDays,
} from "lucide-react";

import { Badge } from "@/components/ui";

import { getLocationLabel } from "@/lib/locations";

import {
  formatPostDate,
  postTypeLabels,
} from "@/lib/post-presentation";

import type {
  ApiResponse,
  PostMatchesResult,
  PostType,
} from "@/types/post";

interface PostMatchingSectionProps {
  sourceType: PostType;
  result: ApiResponse<PostMatchesResult>;
}

export function PostMatchingSection({
  sourceType,
  result,
}: PostMatchingSectionProps) {
  // Không áp dụng matching cho bài nhận nuôi.
  if (sourceType === "adoption") {
    return null;
  }

  const oppositeLabel =
    sourceType === "lost"
      ? "Tìm chủ"
      : "Thất lạc";

  return (
    <section
      aria-labelledby="post-matching-heading"
      className="space-y-5 rounded-card
        bg-accent p-5 sm:p-8 lg:p-10"
    >
      {/* Tiêu đề */}
      <div className="flex items-start gap-3">
        <span
          className="flex size-10 shrink-0
            items-center justify-center
            rounded-xl bg-primary-soft
            text-primary-dark"
        >
          <Sparkles
            size={22}
            aria-hidden="true"
          />
        </span>

        <div className="min-w-0 space-y-1">
          <h2
            id="post-matching-heading"
            className="font-heading text-xl
              font-extrabold text-text
              sm:text-2xl lg:text-3xl"
          >
            Có thể là thú cưng bạn đang tìm
          </h2>

          <p className="text-sm text-text-muted">
            Đối chiếu tự động với bài {oppositeLabel} cùng
            loài, màu lông, khu vực và thời gian.
            Tối đa 5 gợi ý, điểm từ 60/100.
          </p>
        </div>
      </div>

      {/* Không tải được kết quả */}
      {!result.success && (
        <div
          role="status"
          className="rounded-card bg-card
            p-5 text-sm text-text-muted"
        >
          Chưa thể tải gợi ý tương đồng.
          Bạn có thể thử lại sau.
        </div>
      )}

      {/* Không có bài phù hợp */}
      {result.success &&
        result.data.items.length === 0 && (
          <div
            className="rounded-card bg-card
              p-5 text-sm text-text-muted"
          >
            Hiện chưa có bài đăng tương đồng phù hợp.
          </div>
        )}

      {/* Danh sách kết quả */}
      {result.success &&
        result.data.items.length > 0 && (
          <div
            className="grid gap-4
              md:grid-cols-2 xl:grid-cols-3"
          >
            {result.data.items.map(
              ({ post, matchScore }) => {
                const cover = post.images[0]?.url;

                return (
                  <Link
                    key={post._id}
                    href={`/posts/${post._id}`}
                    prefetch={false}
                    className="group flex min-w-0
                      items-start gap-3 rounded-card
                      border border-transparent
                      bg-card p-3
                      transition-shadow
                      hover:border-primary
                      hover:shadow-md"
                  >
                    {/* Ảnh thú cưng */}
                    <div
                      className="relative size-20
                        shrink-0 overflow-hidden
                        rounded-xl bg-background"
                    >
                      {cover ? (
                        <Image
                          src={cover}
                          alt={post.title}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-full
                            items-center
                            justify-center text-xs
                            text-text-muted"
                        >
                          Chưa có ảnh
                        </div>
                      )}
                    </div>

                    {/* Thông tin bài */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <Badge
                        variant={
                          post.type === "lost"
                            ? "danger"
                            : "default"
                        }
                      >
                        {postTypeLabels[post.type]}
                      </Badge>

                      <h3
                        className="line-clamp-2
                          text-sm font-bold text-text
                          group-hover:text-primary-dark"
                      >
                        {post.title}
                      </h3>

                      <p
                        className="flex items-start
                          gap-1 text-xs
                          text-text-muted"
                      >
                        <MapPin
                          size={13}
                          className="mt-0.5 shrink-0"
                          aria-hidden="true"
                        />

                        <span className="break-words">
                          {getLocationLabel(
                            post.city,
                            post.area
                          )}
                        </span>
                      </p>

                      {post.eventDate && (
                        <p
                          className="flex items-start
                            gap-1 text-xs
                            text-text-muted"
                        >
                          <CalendarDays
                            size={13}
                            className="mt-0.5 shrink-0"
                            aria-hidden="true"
                          />

                          <span>
                            {formatPostDate(
                              post.eventDate
                            )}
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Điểm tương đồng */}
                    <div
                      className="shrink-0
                        text-center"
                    >
                      <p
                        className="font-heading
                          text-lg font-extrabold
                          text-primary-dark"
                      >
                        {matchScore}/100
                      </p>

                      <span
                        className="text-xs
                          text-text-muted"
                      >
                        điểm
                      </span>
                    </div>
                  </Link>
                );
              }
            )}
          </div>
        )}

      {/* Cảnh báo bắt buộc theo hợp đồng */}
      <p className="text-xs italic text-text-muted">
        * Kết quả chỉ mang tính gợi ý tham khảo,
        không phải xác suất nhận diện đúng và
        không xác nhận là cùng một thú cưng.
      </p>
    </section>
  );
}