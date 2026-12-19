import type { ReactNode } from "react";
import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  MessageCircle,
  Shield,
  ShieldCheck,
} from "lucide-react";

import {
  Avatar,
  Badge,
} from "@/components/ui";

import type { PostDto, PostType } from "@/types/post";

import { getLocationLabel } from "@/lib/locations";

import {
  formatPostDate,
  formatPetAge,
  getPostStatusLabel,
  postTypeLabels,
  speciesLabels,
  genderLabels,
  colorLabels,
} from "@/lib/post-presentation";

import { PostImageGallery } from "./PostImageGallery";
import { SharePostButton } from "./SharePostButton";

import BookmarkButton from "@/components/saved-posts/BookmarkButton";

interface PostDetailViewProps {
  post: PostDto;
  children?: ReactNode;
  contactAction?: ReactNode;
  reportAction?: ReactNode;
  matching?: ReactNode;
}

const categoryPaths: Record<PostType, string> = {
  lost: "/lost",
  found: "/found",
  adoption: "/adoption",
};

const categoryVariants = {
  lost: "danger",
  found: "default",
  adoption: "success",
} as const;

const locationLabels: Record<PostType, string> = {
  lost: "Khu vực thất lạc",
  found: "Khu vực tìm thấy",
  adoption: "Khu vực",
};

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-background p-3">
      <dt className="font-sans text-xs text-text-muted">
        {label}
      </dt>

      <dd className="mt-1 break-words font-sans text-sm font-semibold text-text">
        {value || "Chưa rõ"}
      </dd>
    </div>
  );
}

export function PostDetailView({
  post,
  children,
  contactAction,
  reportAction,
  matching,
}: PostDetailViewProps) {
  const species =
    post.species === "other"
      ? post.customSpecies ?? speciesLabels.other
      : speciesLabels[post.species];

  const location = getLocationLabel(
    post.city,
    post.area,
  );

  const colors = post.colors
    .map((color) => colorLabels[color])
    .join(", ");

  return (
    <section className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-20">

      {/* Breadcrumb */}
      <nav
        aria-label="Đường dẫn"
        className="flex flex-wrap items-center gap-2 font-sans text-sm text-text-muted"
      >
        <Link
          href="/"
          className="hover:text-primary-dark hover:underline"
        >
          Trang chủ
        </Link>

        <ChevronRight size={14} aria-hidden="true" />

        <Link
          href={categoryPaths[post.type]}
          className="hover:text-primary-dark hover:underline"
        >
          {postTypeLabels[post.type]}
        </Link>

        <ChevronRight size={14} aria-hidden="true" />

        <span
          aria-current="page"
          className="font-semibold text-text"
        >
          {post.title}
        </span>
      </nav>

      {/* Main two-column layout */}
      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">

        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-4">

          {/* Image gallery */}
          <PostImageGallery
            key={post._id}
            images={post.images}
            title={post.title}
          />

          {/* Safety guidance */}
          <Link
            href="/about#safety-heading"
            className="flex items-center gap-4 rounded-card border border-secondary bg-secondary-soft p-4 transition-colors hover:border-primary"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-danger">
              <Shield
                size={23}
                aria-hidden="true"
              />
            </span>

            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-text">
                Lưu ý an toàn khi bàn giao
              </h2>

              <p className="mt-1 font-sans text-xs leading-relaxed text-text-muted sm:text-sm">
                Đọc trước khi hẹn gặp để xác minh chủ
                và tránh lừa đảo.
              </p>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-text text-white">
              <ArrowRight
                size={17}
                aria-hidden="true"
              />
            </span>
          </Link>

        </div>

        {/* RIGHT COLUMN */}
        <div className="min-w-0 space-y-5">

          {/* Post information card */}
          <article className="space-y-5 rounded-card border border-border bg-card p-5 shadow-sm sm:p-6">

            <div className="flex flex-wrap gap-2">
              <Badge variant={categoryVariants[post.type]}>
                {postTypeLabels[post.type]}
              </Badge>

              <Badge
                variant={
                  post.status === "completed"
                    ? "success"
                    : "warning"
                }
              >
                {getPostStatusLabel(post)}
              </Badge>
            </div>

            <h1 className="break-words font-heading text-2xl font-extrabold leading-tight text-text sm:text-3xl">
              {post.title}
            </h1>

            {/* Published date and comment count */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-5 font-sans text-xs text-text-muted sm:text-sm">

              <span className="inline-flex items-center gap-2">
                <CalendarDays
                  size={16}
                  aria-hidden="true"
                />
                Đăng {formatPostDate(post.createdAt)}
              </span>

              <span className="inline-flex items-center gap-2">
                <MessageCircle
                  size={16}
                  aria-hidden="true"
                />
                {post.commentCount} bình luận
              </span>

            </div>

            {/* Pet information */}
            <section className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-text">
                Thông tin thú cưng
              </h2>

              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">

                <DetailField
                  label="Tên thú cưng"
                  value={post.petName || "Chưa rõ"}
                />

                <DetailField
                  label="Loài"
                  value={species}
                />

                <DetailField
                  label="Giống"
                  value={post.breed || "Chưa rõ"}
                />

                <DetailField
                  label="Giới tính"
                  value={genderLabels[post.gender]}
                />

                <DetailField
                  label="Độ tuổi"
                  value={
                    formatPetAge(post.ageMonths) ||
                    "Chưa rõ"
                  }
                />

                <DetailField
                  label="Màu lông"
                  value={colors || "Chưa rõ"}
                />

                <DetailField
                  label={locationLabels[post.type]}
                  value={location}
                />

                {post.eventDate &&
                  post.type !== "adoption" && (
                    <DetailField
                      label={
                        post.type === "lost"
                          ? "Ngày thất lạc"
                          : "Ngày tìm thấy"
                      }
                      value={formatPostDate(post.eventDate)}
                    />
                  )}

              </dl>
            </section>

            {/* Identification */}
            {post.characteristics && (
              <div className="rounded-xl bg-cream p-4">
                <h3 className="font-heading text-sm font-bold text-text">
                  Đặc điểm nhận dạng
                </h3>

                <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
                  {post.characteristics}
                </p>
              </div>
            )}

            {/* Detailed description */}
            <section className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-text">
                Mô tả chi tiết
              </h2>

              <p className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
                {post.description}
              </p>
            </section>

            {post.healthCondition && (
              <section className="space-y-2 border-t border-border pt-4">
                <h3 className="font-heading text-base font-bold text-text">
                  Tình trạng sức khỏe
                </h3>

                <p className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
                  {post.healthCondition}
                </p>
              </section>
            )}

            {post.type === "adoption" &&
              post.adoptionCondition && (
                <section className="space-y-2 border-t border-border pt-4">
                  <h3 className="font-heading text-base font-bold text-text">
                    Điều kiện nhận nuôi
                  </h3>

                  <p className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
                    {post.adoptionCondition}
                  </p>
                </section>
              )}

          </article>

          {/* Author and actions card */}
          <article className="space-y-5 rounded-card border border-border bg-card p-5 shadow-sm sm:p-6">

            <div className="flex items-center gap-3">
              <Avatar
                name={post.author.name}
                src={post.author.avatarUrl}
                size="lg"
              />

              <div className="min-w-0">
                <p className="break-words font-heading text-lg font-bold text-text">
                  {post.author.name}
                </p>

                <p className="font-sans text-xs text-text-muted">
                  Người đăng
                </p>
              </div>
            </div>

            {/* Main contact action */}
            {contactAction && (
              <div className="w-full [&>button]:rounded-full">
                {contactAction}
              </div>
            )}

            {/* Bookmark, Share, Report */}
            <div
              className={`grid grid-cols-1 gap-2 ${
                reportAction
                  ? "sm:grid-cols-3"
                  : "sm:grid-cols-2"
              }`}
            >

              <div className="min-w-0 [&>button]:rounded-full [&>button]:px-2">
                <BookmarkButton
                  postId={post._id}
                  variant="button"
                  className="w-full"
                />
              </div>

              <div className="min-w-0 [&>button]:rounded-full [&>button]:px-2">
                <SharePostButton
                  postId={post._id}
                  title={post.title}
                />
              </div>

              {reportAction && (
                <div className="min-w-0 [&>button]:rounded-full [&>button]:px-2">
                  {reportAction}
                </div>
              )}

            </div>

            {/* Safety reminder */}
            <div className="flex items-start gap-3 border-t border-border pt-4">

              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-success"
                aria-hidden="true"
              />

              <p className="font-sans text-xs leading-relaxed text-text-muted sm:text-sm">
                Hãy gặp mặt ở nơi công cộng và đối chiếu
                đặc điểm, hình ảnh của thú cưng trước khi
                bàn giao. PawHome không thu bất kỳ khoản
                phí bàn giao nào.
              </p>

            </div>

          </article>

        </div>
      </div>

      {/* Pet Matching */}
{matching}

{/* Comments and other detail sections */}
{children}

    </section>
  );
}