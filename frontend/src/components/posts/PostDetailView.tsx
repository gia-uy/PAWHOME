import type { ReactNode } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  MapPin,
} from "lucide-react";

import {
  Avatar,
  Badge,
} from "@/components/ui";

import type { PostDto, PostType } from "@/types/post";

import { getLocationLabel } from "@/lib/locations";

import {
  formatPostDate,
  getPetInfo,
  getPostStatusLabel,
  postTypeLabels,
  speciesLabels,
} from "@/lib/post-presentation";

import { PostImageGallery } from "./PostImageGallery";
import { SharePostButton } from "./SharePostButton";
import BookmarkButton from "@/components/saved-posts/BookmarkButton";

interface PostDetailViewProps {
  post: PostDto;
  children?: ReactNode;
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

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-background p-3">
      <dt className="font-sans text-xs font-semibold text-text-muted">
        {label}
      </dt>

      <dd className="mt-1 break-words font-sans text-sm font-semibold text-text">
        {value}
      </dd>
    </div>
  );
}

export function PostDetailView({
  post,
  children,
}: PostDetailViewProps) {
  const species =
    post.species === "other"
      ? post.customSpecies ?? speciesLabels.other
      : speciesLabels[post.species];

  return (
    <section className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-20">

      {/* Back to category */}
      <Link
        href={categoryPaths[post.type]}
        className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-primary-dark hover:underline"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Quay lại {postTypeLabels[post.type].toLowerCase()}
      </Link>

      {/* Images and main information */}
      <article className="grid gap-6 rounded-card border border-border bg-card p-4 shadow-sm sm:p-6 md:grid-cols-2 lg:gap-8">

        <PostImageGallery
          key={post._id}
          images={post.images}
          title={post.title}
        />

        <div className="min-w-0 space-y-5">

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

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-sm text-text-muted">

            <span className="inline-flex items-center gap-2">
              <MapPin
                size={17}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              {getLocationLabel(post.city, post.area)}
            </span>

            <span className="inline-flex items-center gap-2">
              <CalendarDays
                size={17}
                aria-hidden="true"
              />
              {formatPostDate(post.createdAt)}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3">
            <DetailField
              label="Tên thú cưng"
              value={post.petName || "Chưa rõ"}
            />

            <DetailField
              label="Loài"
              value={species}
            />

            <div className="col-span-2">
              <DetailField
                label="Thông tin thú cưng"
                value={getPetInfo(post)}
              />
            </div>

            {post.eventDate && post.type !== "adoption" && (
              <div className="col-span-2">
                <DetailField
                  label={
                    post.type === "lost"
                      ? "Ngày thất lạc"
                      : "Ngày tìm thấy"
                  }
                  value={formatPostDate(post.eventDate)}
                />
              </div>
            )}
          </dl>

          <div className="flex items-center gap-3 border-t border-border pt-5">
            <Avatar
              name={post.author.name}
              src={post.author.avatarUrl}
              size="lg"
            />

            <div className="min-w-0">
              <p className="font-sans text-xs text-text-muted">
                Người đăng
              </p>

              <p className="break-words font-heading text-lg font-bold text-text">
                {post.author.name}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
  <SharePostButton
    postId={post._id}
    title={post.title}
  />

  <BookmarkButton
    postId={post._id}
    variant="button"
    className="w-full"
  />
</div>

        </div>
      </article>

      {/* Detailed description */}
      <article className="space-y-5 rounded-card border border-border bg-card p-5 sm:p-6">

        <h2 className="font-heading text-xl font-bold text-text">
          Mô tả chi tiết
        </h2>

        <p className="whitespace-pre-wrap break-words font-sans leading-relaxed text-text">
          {post.description}
        </p>

        {post.characteristics && (
          <div className="border-t border-border pt-4">
            <h3 className="font-heading text-base font-bold text-text">
              Đặc điểm nhận dạng
            </h3>

            <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
              {post.characteristics}
            </p>
          </div>
        )}

        {post.healthCondition && (
          <div className="border-t border-border pt-4">
            <h3 className="font-heading text-base font-bold text-text">
              Tình trạng sức khỏe
            </h3>

            <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
              {post.healthCondition}
            </p>
          </div>
        )}

        {post.type === "adoption" && post.adoptionCondition && (
          <div className="border-t border-border pt-4">
            <h3 className="font-heading text-base font-bold text-text">
              Điều kiện nhận nuôi
            </h3>

            <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
              {post.adoptionCondition}
            </p>
          </div>
        )}

      </article>

      {children}
    </section>
  );
}
