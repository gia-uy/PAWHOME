"use client";

import {
  useMemo,
  useRef,
  useState,
} from "react";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  Check,
  Clock,
  Eye,
  EyeOff,
  PawPrint,
  Search,
  Trash2,
} from "lucide-react";

import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  useToast,
} from "@/components/ui";

import AdminPagination from "./AdminPagination";

import {
  useAdminContentList,
} from "@/hooks/useAdminContentList";

import {
  formatPostDate,
  getPetInfo,
  getPostStatusLabel,
  postTypeLabels,
} from "@/lib/post-presentation";

import type {
  PostType,
  PostListStatus,
} from "@/types/post";

import type {
  AdminContentService,
  AdminPostDto,
  AdminPostListQuery,
  AdminPostVisibility,
} from "@/types/adminContent";

interface AdminPostsViewProps {
  service: AdminContentService;
  headerActions?: ReactNode;
}

type PostAction = {
  kind: "visibility" | "delete";
  post: AdminPostDto;
};

type TypeFilter = PostType | "all";

const PAGE_SIZE = 5;

const typeOptions: {
  value: TypeFilter;
  label: string;
}[] = [
  { value: "all", label: "Tất cả" },
  { value: "lost", label: "Thất lạc" },
  { value: "found", label: "Tìm chủ" },
  { value: "adoption", label: "Nhận nuôi" },
];

const typeVariants = {
  lost: "danger",
  found: "default",
  adoption: "success",
} as const;

const statusOptions = [
  { value: "all", label: "Mọi trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "completed", label: "Đã hoàn thành" },
];

const actionClass = `
  inline-flex items-center justify-center
  gap-1.5 rounded-lg px-2.5 py-2
  text-xs font-semibold
  transition-colors
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-primary
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

function TypeBadge({
  post,
}: {
  post: AdminPostDto;
}) {
  return (
    <Badge variant={typeVariants[post.type]}>
      <span className="mr-1.5 size-1.5
        rounded-full bg-current" />
      {postTypeLabels[post.type]}
    </Badge>
  );
}

function StatusBadge({
  post,
}: {
  post: AdminPostDto;
}) {
  const completed = post.status === "completed";

  return (
    <Badge
      variant={completed ? "success" : "warning"}
      className="gap-1.5"
    >
      {completed
        ? <Check size={13} />
        : <Clock size={13} />}
      {getPostStatusLabel(post)}
    </Badge>
  );
}

function FilterPill({
  label,
  active,
  disabled,
  count,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center
        gap-2 whitespace-nowrap rounded-full
        border px-3.5 py-2 text-xs
        transition-colors
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-primary
        disabled:opacity-50 ${
          active
            ? "border-text bg-text text-white"
            : "border-border bg-card text-text hover:bg-background"
        }`}
    >
      {label}

      {count !== undefined && (
        <span
          className="rounded-full
            bg-primary-dark px-2 py-0.5
            text-[11px] text-white"
        >
          {count.toLocaleString("vi-VN")}
        </span>
      )}
    </button>
  );
}

export default function AdminPostsView({
  service,
  headerActions,
}: AdminPostsViewProps) {
  const { toast } = useToast();

  const [searchInput, setSearchInput] =
    useState("");

  const [keyword, setKeyword] = useState("");

  const [type, setType] =
    useState<TypeFilter>("all");

  const [status, setStatus] =
    useState<PostListStatus>("all");

  const [visibility, setVisibility] =
    useState<AdminPostVisibility>("all");

  const [page, setPage] = useState(1);

  const [detail, setDetail] =
    useState<AdminPostDto | null>(null);

  const [action, setAction] =
    useState<PostAction | null>(null);

  const [isMutating, setIsMutating] =
    useState(false);

  const mutationLock = useRef(false);

  const query = useMemo<AdminPostListQuery>(
    () => ({
      keyword: keyword || undefined,
      type: type === "all" ? undefined : type,
      status,
      visibility,
      page,
      limit: PAGE_SIZE,
    }),
    [keyword, type, status, visibility, page]
  );

  const {
    data,
    error,
    isLoading,
    reload,
  } = useAdminContentList<
    AdminPostDto,
    AdminPostListQuery
  >(
    query,
    service.listPosts,
    setPage
  );

  function changeType(value: TypeFilter) {
    setType(value);

    if (value === "all") {
      setVisibility("all");
    }

    setPage(1);
  }

  function changeVisibility(
    value: AdminPostVisibility
  ) {
    setVisibility(
      visibility === value ? "all" : value
    );

    setPage(1);
  }

  function closeConfirm() {
    if (!mutationLock.current) {
      setAction(null);
    }
  }

  async function handleConfirm() {
    if (!action || mutationLock.current) return;

    mutationLock.current = true;
    setIsMutating(true);

    try {
      const result =
        action.kind === "delete"
          ? await service.deletePost(
              action.post._id
            )
          : await service.updatePostVisibility(
              action.post._id,
              {
                isHidden: !action.post.isHidden,
              }
            );

      if (!result.success) {
        toast({
          type: "error",
          message: result.message,
        });

        return;
      }

      const message =
        action.kind === "delete"
          ? "Đã xóa bài đăng."
          : action.post.isHidden
            ? "Đã hiện lại bài đăng."
            : "Đã ẩn bài đăng.";

      toast({
        type: "success",
        message,
      });

      setAction(null);
      reload();
    } catch {
      toast({
        type: "error",
        message:
          "Không thể thực hiện thao tác. Vui lòng thử lại.",
      });
    } finally {
      mutationLock.current = false;
      setIsMutating(false);
    }
  }

  const confirmLabel =
    action?.kind === "delete"
      ? "Xóa bài đăng"
      : action?.post.isHidden
        ? "Hiện bài đăng"
        : "Ẩn bài đăng";

  const confirmMessage =
    action?.kind === "delete"
      ? `Bạn có chắc muốn xóa bài đăng "${action.post.title}" không? Bài đăng sẽ không còn hiển thị công khai.`
      : action?.post.isHidden
        ? `Bạn muốn hiện lại bài đăng "${action.post.title}"?`
        : `Bạn muốn ẩn bài đăng "${action?.post.title ?? ""}" khỏi trang công khai?`;

  const showTotal =
    type === "all" &&
    visibility === "all" &&
    status === "all" &&
    !keyword;

  return (
    <section className="w-full min-w-0 space-y-6">
      {/* Tiêu đề trang */}
      <header className="flex flex-wrap items-start justify-between gap-4">
  <div className="min-w-0">
        <h1
          className="font-heading text-h2
            font-extrabold text-text"
        >
          Quản lý bài đăng
        </h1>

        <p className="mt-1 text-sm text-text-muted">
          Ẩn hoặc xóa bài đăng vi phạm
          (mua bán, thu phí, nội dung sai sự thật).
        </p>
        </div>

  {headerActions}
</header>

      <div
        className="overflow-hidden
          rounded-[20px] border border-border
          bg-card"
      >
        {/* Tìm kiếm và bộ lọc */}
        <div
          className="flex flex-wrap items-center
            gap-3 p-5"
        >
          <form
            className="relative w-full max-w-[360px]"
            onSubmit={(event) => {
              event.preventDefault();
              setKeyword(searchInput.trim());
              setPage(1);
            }}
          >
            <button
              type="submit"
              aria-label="Tìm kiếm bài đăng"
              disabled={isMutating}
              className="absolute left-3 top-1/2
                -translate-y-1/2 text-text-muted
                hover:text-primary-dark"
            >
              <Search size={18} />
            </button>

            <Input
              type="search"
              aria-label="Tìm bài đăng"
              placeholder="Tìm theo tiêu đề..."
              value={searchInput}
              maxLength={100}
              disabled={isMutating}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              className="bg-background pl-10"
            />
          </form>

          {typeOptions.map((option) => (
            <FilterPill
              key={option.value}
              label={option.label}
              active={
                type === option.value &&
                (
                  option.value !== "all" ||
                  visibility === "all"
                )
              }
              disabled={isMutating}
              count={
                option.value === "all" &&
                showTotal
                  ? data?.total
                  : undefined
              }
              onClick={() =>
                changeType(option.value)
              }
            />
          ))}

          <FilterPill
            label="Đã ẩn"
            active={visibility === "hidden"}
            disabled={isMutating}
            onClick={() =>
              changeVisibility("hidden")
            }
          />

          <FilterPill
            label="Công khai"
            active={visibility === "visible"}
            disabled={isMutating}
            onClick={() =>
              changeVisibility("visible")
            }
          />

          <div className="w-full sm:w-44">
            <Select
              aria-label="Lọc trạng thái bài đăng"
              options={statusOptions}
              value={status}
              disabled={isMutating}
              onChange={(event) => {
                setStatus(
                  event.target.value as PostListStatus
                );
                setPage(1);
              }}
              className="bg-background"
            />
          </div>
        </div>

        {/* Trạng thái tải dữ liệu */}
        {isLoading && (
          <div
            role="status"
            className="p-12 text-center
              text-sm text-text-muted"
          >
            Đang tải danh sách bài đăng...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="space-y-4 border-t
              border-border p-12 text-center"
          >
            <p className="text-sm text-danger">
              {error.message}
            </p>

            <Button
              variant="outline"
              onClick={reload}
            >
              Thử lại
            </Button>
          </div>
        )}

        {/* Bảng quản lý bài đăng */}
        {data && (
          <>
            <div className="overflow-x-auto">
              <table
                className="w-full min-w-[1000px]
                  text-left text-[13px]"
              >
                <thead
                  className="bg-background
                    text-[11px] font-semibold
                    uppercase text-text-muted"
                >
                  <tr>
                    <th className="w-[32%] px-5 py-3">
                      Bài đăng
                    </th>
                    <th className="px-3 py-3">
                      Loại
                    </th>
                    <th className="px-3 py-3">
                      Người đăng
                    </th>
                    <th className="px-3 py-3">
                      Trạng thái
                    </th>
                    <th className="px-3 py-3">
                      Hiển thị
                    </th>
                    <th className="px-3 py-3">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {data.items.map((post) => (
                    <tr
                      key={post._id}
                      className="border-b border-border/30
                        last:border-b-0
                        even:bg-background/50
                        hover:bg-background"
                    >
                      <td className="px-5 py-4">
                        <div
                          className="flex items-center
                            gap-3"
                        >
                          {post.images[0]?.url ? (
                            <Image
                              src={post.images[0].url}
                              alt=""
                              width={56}
                              height={44}
                              unoptimized
                              className="h-11 w-14
                                shrink-0 rounded-[10px]
                                object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-11 w-14
                                shrink-0 items-center
                                justify-center rounded-[10px]
                                bg-primary-soft
                                text-primary-dark"
                            >
                              <PawPrint size={23} />
                            </div>
                          )}

                          <div className="min-w-0">
                            <p
                              className="line-clamp-2
                                font-bold text-text"
                            >
                              {post.title}
                            </p>

                            <p
                              className="mt-1 text-[11px]
                                text-text-muted"
                            >
                              Đăng{" "}
                              {formatPostDate(
                                post.createdAt
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <TypeBadge post={post} />
                      </td>

                      <td className="px-3 py-4">
                        {post.author.name}
                      </td>

                      <td className="px-3 py-4">
                        <StatusBadge post={post} />
                      </td>

                      <td className="px-3 py-4">
                        {post.isHidden ? (
                          <span
                            className="whitespace-nowrap
                              rounded-full bg-background
                              px-2.5 py-1 text-xs
                              text-text-muted"
                          >
                            Đã ẩn
                          </span>
                        ) : (
                          <Badge
                            variant="success"
                            className="whitespace-nowrap"
                          >
                            Công khai
                          </Badge>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <div
                          className="flex items-center
                            gap-2 whitespace-nowrap"
                        >
                          <button
                            type="button"
                            title="Xem bài đăng"
                            aria-label={`Xem ${post.title}`}
                            disabled={isMutating}
                            onClick={() =>
                              setDetail(post)
                            }
                            className={`${actionClass}
                              bg-background`}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setAction({
                                kind: "visibility",
                                post,
                              })
                            }
                            className={`${actionClass} ${
                              post.isHidden
                                ? "bg-success-soft text-success"
                                : "bg-cream text-text"
                            }`}
                          >
                            {post.isHidden
                              ? <Eye size={14} />
                              : <EyeOff size={14} />}
                            {post.isHidden
                              ? "Hiện"
                              : "Ẩn"}
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setAction({
                                kind: "delete",
                                post,
                              })
                            }
                            className={`${actionClass}
                              bg-secondary-soft
                              text-danger`}
                          >
                            <Trash2 size={14} />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {data.items.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-12 text-center
                          text-sm text-text-muted"
                      >
                        Không tìm thấy bài đăng phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <AdminPagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              totalPages={data.totalPages}
              itemLabel="bài đăng"
              disabled={isMutating}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Xem bài đăng, kể cả bài đang ẩn */}
      <Modal
        isOpen={detail !== null}
        onClose={() => setDetail(null)}
        title="Chi tiết bài đăng"
      >
        {detail && (
          <div
            className="max-h-[65vh] space-y-4
              overflow-y-auto"
          >
            {detail.images[0]?.url && (
              <Image
                src={detail.images[0].url}
                alt={detail.title}
                width={500}
                height={240}
                unoptimized
                className="h-52 w-full
                  rounded-card object-cover"
              />
            )}

            <div className="flex flex-wrap gap-2">
              <TypeBadge post={detail} />
              <StatusBadge post={detail} />
            </div>

            <h3 className="font-heading text-xl
              font-bold">
              {detail.title}
            </h3>

            <p className="text-sm text-text-muted">
              {getPetInfo(detail)}
            </p>

            <p className="text-sm text-text-muted">
              Người đăng: {detail.author.name}
              {" · "}
              {formatPostDate(detail.createdAt)}
            </p>

            <p className="text-sm">
              Hiển thị:{" "}
              {detail.isHidden
                ? "Đã ẩn"
                : "Công khai"}
            </p>

            <p
              className="whitespace-pre-wrap
                break-words text-sm leading-6"
            >
              {detail.description}
            </p>
            {/* Truy cập bài đăng công khai */}
{!detail.isHidden && detail.deletedAt === null ? (
  <div className="flex justify-end border-t border-border pt-4">
    <Link
      href={`/posts/${encodeURIComponent(detail._id)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center
        rounded-xl bg-primary px-5 py-3
        text-sm font-bold text-white
        transition-colors hover:bg-primary-dark
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-primary"
    >
      Xem bài đăng
    </Link>
  </div>
) : (
  <p className="rounded-xl bg-background p-3 text-sm text-text-muted">
    Bài đăng không công khai. Bạn vẫn có thể xem nội dung tại đây.
  </p>
)}
          </div>
        )}
      </Modal>

      {/* Xác nhận thao tác quản trị */}
      <ConfirmDialog
        isOpen={action !== null}
        onClose={closeConfirm}
        title={confirmLabel}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        isLoading={isMutating}
        onConfirm={handleConfirm}
      />
    </section>
  );
}