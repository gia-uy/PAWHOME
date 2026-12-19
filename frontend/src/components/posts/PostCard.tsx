import Image from "next/image";
import Link from "next/link";
import { Bookmark, Check, Clock3, MapPin } from "lucide-react";
import type { PostDto, PostType } from "@/types/post";
import { getLocationLabel } from "@/lib/locations";
import { formatPostDate, getAuthorInitials, getPetInfo, getPostStatusLabel } from "@/lib/post-presentation";

export interface PostCardProps {
  post: PostDto;
  layout?: "default" | "category-grid" | "category-list";
}

const categoryConfig: Record<
  PostType,
  { label: string; className: string }
> = {
  lost: {
    label: "Thất lạc",
    className: "bg-secondary-soft text-danger",
  },
  found: {
    label: "Tìm chủ",
    className: "bg-primary-soft text-primary",
  },
  adoption: {
    label: "Nhận nuôi",
    className: "bg-success-soft text-success",
  },
};

export function PostCard({ post, layout = "default" }: PostCardProps) {
  const category = categoryConfig[post.type];
  const cover = post.images[0]?.url;
  const list = layout === "category-list";
  const isCategory = layout !== "default";
  const completed = isCategory && post.status === "completed";

  return (
    <Link
      href={`/posts/${post._id}`}
      aria-label={`Xem bài đăng: ${post.title}`}
      className={`
        group flex h-full w-full min-w-0
        flex-col gap-1 overflow-hidden
        rounded-2xl border border-border
        bg-card p-2 pb-1
        shadow-[0_6px_18px_rgba(41,36,36,0.06)]
        transition-shadow hover:shadow-lg
        ${list ? "sm:flex-row sm:items-stretch" : ""}
      `}
    >
      {/* Pet Image */}
      <div className={`
        relative w-full shrink-0 overflow-hidden rounded-xl
        ${list ? "h-[200px] sm:h-auto sm:min-h-[200px] sm:w-[250px]" : isCategory ? "aspect-[1.42] h-auto" : "h-[200px]"}
      `}>
        {cover ? <Image
          src={cover}
          alt={post.title}
          fill
          sizes={list ? "(max-width: 640px) 100vw, 250px" : isCategory ? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" : "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"}
          className="
            object-cover transition-transform
            duration-300 group-hover:scale-[1.03]
          "
        /> : (
          <div className="flex h-full items-center justify-center bg-background text-sm text-text-muted">
            Chưa có ảnh
          </div>
        )}

        {/* Category Badge */}
        <span className={`
          absolute left-[14px] top-[14px]
          inline-flex items-center gap-1.5
          rounded-full px-2.5 py-1
          font-sans text-xs font-semibold
          ${category.className}
        `}>
          <span
            className="size-[7px] rounded-full bg-current"
            aria-hidden="true"
          />
          {category.label}
        </span>

        {/* Save interaction is implemented in TV1-09, not here. */}
        <span
          aria-hidden="true"
          className="
            absolute right-[10px] top-[10px]
            flex size-9 items-center justify-center
            rounded-full bg-card text-text-muted opacity-50
            shadow-sm
          "
        >
          <Bookmark size={18} />
        </span>
      </div>

      {/* Card Content */}
      <div className="
        flex w-full min-w-0 flex-1 flex-col
        items-start gap-2.5
        px-[18px] pb-[18px] pt-4
      ">
        {/* Status */}
        <span className={`
          inline-flex items-center gap-1.5
          rounded-full px-2.5 py-1 font-sans text-xs font-semibold
          ${completed ? "bg-success-soft text-success" : "bg-cream text-text"}
        `}>
          {completed ? <Check size={13} aria-hidden="true" /> : <Clock3 size={13} aria-hidden="true" />}
          {getPostStatusLabel(post)}
        </span>

        {/* Title */}
        <h3 className="
          line-clamp-2 w-full
          font-heading text-[19px] font-bold
          leading-[1.2] text-text
          transition-colors group-hover:text-primary-dark
        ">
          {post.title}
        </h3>

        {/* Pet Information */}
        <p className="
          w-full truncate
          font-sans text-[13px] text-text-muted
        ">
          {getPetInfo(post)}
        </p>

        {/* Location */}
        <div className="flex w-full items-center gap-1.5">
          <MapPin
            size={15}
            className={`shrink-0 ${isCategory ? "text-primary" : "text-text-muted"}`}
          />

          <span className="
            truncate font-sans text-[13px]
            font-medium text-text
          ">
            {getLocationLabel(post.city, post.area)}
          </span>
        </div>

        {/* Divider */}
        <div className="mt-1 h-px w-full bg-border" />

        {/* Author and Time */}
        <div className="
          flex w-full items-center justify-between
          gap-2
        ">
          <div className="flex min-w-0 items-center gap-2">
            <span className="
              flex size-[26px] shrink-0
              items-center justify-center
              rounded-full bg-text
              font-sans text-[10px] font-bold text-white
            ">
              {getAuthorInitials(post.author.name)}
            </span>

            <span className="
              truncate font-sans text-[13px]
              font-medium text-text
            ">
              {post.author.name}
            </span>
          </div>

          <span className="
            shrink-0 font-sans text-xs
            text-text-muted
          ">
            {formatPostDate(post.createdAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}
