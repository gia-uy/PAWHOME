"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Image from "next/image";
import Link from "next/link";

import {
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import {
  Badge,
  Button,
  Select,
  ConfirmDialog,
  Pagination,
} from "@/components/ui";

import {
  useToast,
} from "@/components/ui/ToastProvider";

import {
  getPostStatusLabel,
  getPetInfo,
  postTypeLabels,
  formatPostDate,
} from "@/lib/post-presentation";

import {
  getLocationLabel,
} from "@/lib/locations";

import type {
  OwnerPostService,
} from "@/services/postOwnerService";

import type {
  ApiResponse,
  OwnerPostDto,
  Paged,
  PostListStatus,
  PostStatus,
} from "@/types/post";

interface MyPostsViewProps {
  service: OwnerPostService;
}

interface LoadResult {
  service: OwnerPostService;
  status: PostListStatus;
  page: number;
  attempt: number;

  response: ApiResponse<Paged<OwnerPostDto>> | null;

  message?: string;
}

const statusOptions = [
  {
    value: "all",
    label: "Tất cả",
  },
  {
    value: "active",
    label: "Đang hoạt động",
  },
  {
    value: "completed",
    label: "Đã hoàn thành",
  },
];

const statusActionLabels = {
  lost: {
    active: "Đánh dấu đã tìm thấy",
    completed: "Tiếp tục tìm kiếm",
  },

  found: {
    active: "Đánh dấu đã về với chủ",
    completed: "Tiếp tục tìm chủ",
  },

  adoption: {
    active: "Đánh dấu đã được nhận nuôi",
    completed: "Tiếp tục tìm người nhận nuôi",
  },
} as const;

interface StatusTarget {
  post: OwnerPostDto;
  nextStatus: PostStatus;
  service: OwnerPostService;
}

export default function MyPostsView({
  service,
}: MyPostsViewProps) {
  const { toast } = useToast();

  const [status, setStatus] =
    useState<PostListStatus>("all");

  const [page, setPage] = useState(1);

  const [attempt, setAttempt] = useState(0);

  const [loaded, setLoaded] =
    useState<LoadResult | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<OwnerPostDto | null>(null);

  const [isDeleting, setIsDeleting] =
    useState(false);

  // Ngăn gửi yêu cầu xóa nhiều lần
  const deletingRef = useRef(false);

  const [statusTarget, setStatusTarget] =
  useState<StatusTarget | null>(null);

const [isUpdatingStatus, setIsUpdatingStatus] =
  useState(false);

const statusUpdatingRef = useRef(false);

const statusScopeRef = useRef<object | null>(
  null
);

const currentStatusTarget =
  statusTarget?.service === service
    ? statusTarget
    : null;

const isBusy = isDeleting || isUpdatingStatus;

// Bỏ qua kết quả cũ khi service thay đổi
// hoặc component đã unmount
useEffect(() => {
  const scope = {};

  statusScopeRef.current = scope;

  return () => {
    if (statusScopeRef.current === scope) {
      statusScopeRef.current = null;
    }
  };
}, [service]);

  // Tải danh sách bài đăng của tôi

  useEffect(() => {
    const controller = new AbortController();

    async function loadPosts() {
      try {
        const response = await service.listMine(
          {
            status,
            page,
            limit: 12,
          },
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        // Xử lý khi trang cuối không còn bài đăng

        if (response.success) {
          const lastPage = Math.max(
            1,
            response.data.totalPages
          );

          if (page > lastPage) {
            setPage(lastPage);
            return;
          }
        }

        setLoaded({
          service,
          status,
          page,
          attempt,
          response,
        });
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({
            service,
            status,
            page,
            attempt,
            response: null,
            message:
              "Không thể tải danh sách bài đăng.",
          });
        }
      }
    }

    void loadPosts();

    return () => {
      controller.abort();
    };
  }, [service, status, page, attempt]);

  const current =
    loaded?.service === service &&
    loaded.status === status &&
    loaded.page === page &&
    loaded.attempt === attempt
      ? loaded
      : null;

  // Xử lý xác nhận xóa mềm

  async function handleDelete() {
    if (
  !deleteTarget ||
  deletingRef.current ||
  statusUpdatingRef.current
) {
  return;
}

    deletingRef.current = true;
    setIsDeleting(true);

    try {
      const result = await service.deletePost(
        deleteTarget._id
      );

      if (!result.success) {
        toast({
          type: "error",
          message: result.message,
        });

        return;
      }

      toast({
        type: "success",
        message: "Xóa bài đăng thành công!",
      });

      setDeleteTarget(null);

      // Tải lại danh sách sau khi xóa
      setAttempt((value) => value + 1);
    } catch {
      toast({
        type: "error",
        message:
          "Không thể xóa bài đăng. Vui lòng thử lại.",
      });
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }

  function closeDeleteDialog() {
    if (!deletingRef.current) {
      setDeleteTarget(null);
    }
  }
  async function handleUpdateStatus() {
  if (
    !currentStatusTarget ||
    statusUpdatingRef.current ||
    deletingRef.current
  ) {
    return;
  }

  const scope = statusScopeRef.current;

  if (!scope) {
    return;
  }

  const { post, nextStatus } = currentStatusTarget;

  statusUpdatingRef.current = true;
  setIsUpdatingStatus(true);

  try {
    const result = await service.updatePostStatus(
      post._id,
      { status: nextStatus }
    );

    if (statusScopeRef.current !== scope) {
      return;
    }

    if (!result.success) {
      toast({
        type: "error",
        message: result.message,
      });

      return;
    }

    toast({
      type: "success",
      message: "Cập nhật trạng thái bài đăng thành công!",
    });

    setStatusTarget(null);

    // Tải lại dữ liệu theo bộ lọc hiện tại
    setAttempt((value) => value + 1);
  } catch {
    if (statusScopeRef.current !== scope) {
      return;
    }

    toast({
      type: "error",
      message:
        "Không thể cập nhật trạng thái. Vui lòng thử lại.",
    });
  } finally {
    statusUpdatingRef.current = false;

    if (statusScopeRef.current !== null) {
      setIsUpdatingStatus(false);
    }
  }
}

function closeStatusDialog() {
  if (!statusUpdatingRef.current) {
    setStatusTarget(null);
  }
}

  return (
    <main
      className="mx-auto w-full max-w-6xl
        px-4 py-8 sm:px-6 lg:py-12"
    >
      {/* Tiêu đề trang */}

      <div
        className="mb-8 flex flex-wrap
          items-center justify-between gap-4"
      >
        <div className="space-y-2">
          <h1
            className="text-3xl font-bold
              text-text sm:text-4xl"
          >
            Bài đăng của tôi
          </h1>

          <p className="text-text-muted">
            Quản lý những bài đăng bạn đã tạo.
          </p>
        </div>

        <Link
          href="/posts/create"
          className="inline-flex items-center
            justify-center gap-2 rounded-button
            bg-primary px-5 py-3 text-sm
            font-bold text-white
            hover:bg-primary-dark"
        >
          <Plus size={18} aria-hidden="true" />
          Đăng bài mới
        </Link>
      </div>

      {/* Bộ lọc */}

      <div
        className="mb-6 flex flex-wrap
          items-end justify-between gap-4
          rounded-2xl border border-border
          bg-card p-4"
      >
        <div className="w-full sm:max-w-xs">
          <Select
            label="Trạng thái bài đăng"
            options={statusOptions}
            value={status}
            disabled={isBusy}
            onChange={(event) => {
              setStatus(
                event.target.value as PostListStatus
              );

              setPage(1);
            }}
          />
        </div>

        {current?.response?.success && (
          <p className="text-sm text-text-muted">
            {current.response.data.total} bài đăng
          </p>
        )}
      </div>

      {/* Đang tải */}

      {!current && (
        <div
          role="status"
          className="py-20 text-center
            text-text-muted"
        >
          Đang tải bài đăng...
        </div>
      )}

      {/* Lỗi tải danh sách */}

      {current && !current.response?.success && (
        <section
          className="space-y-4 rounded-2xl
            border border-border bg-card
            p-10 text-center"
        >
          <h2 className="text-lg font-bold text-text">
            Không thể tải danh sách
          </h2>

          <p role="alert" className="text-text-muted">
            {
              current.response?.message ??
              current.message ??
              "Vui lòng thử lại."
            }
          </p>

          <Button
            variant="outline"
            onClick={() => setAttempt(
              (value) => value + 1
            )}
          >
            Thử lại
          </Button>
        </section>
      )}

      {/* Danh sách bài đăng */}

      {current?.response?.success && (
        <>
          {current.response.data.items.length === 0 ? (
            <section
              className="space-y-4 rounded-2xl
                border border-border bg-card
                p-12 text-center"
            >
              <h2
                className="text-xl font-bold text-text"
              >
                Không có bài đăng
              </h2>

              <p className="text-text-muted">
                {status === "all"
                  ? "Bạn chưa có bài đăng nào."
                  : "Không có bài đăng phù hợp với bộ lọc."}
              </p>

              {status === "all" ? (
                <Link
                  href="/posts/create"
                  className="inline-flex rounded-button
                    bg-primary px-5 py-3
                    text-sm font-bold text-white"
                >
                  Tạo bài đăng mới
                </Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatus("all");
                    setPage(1);
                  }}
                >
                  Xem tất cả
                </Button>
              )}
            </section>
          ) : (
            <div className="space-y-4">
              {current.response.data.items.map((post) => (
                <article
                  key={post._id}
                  className="flex flex-col gap-5
                    rounded-2xl border border-border
                    bg-card p-4 sm:flex-row sm:p-5"
                >
                  {/* Ảnh đại diện bài đăng */}

                  <div
                    className="relative aspect-[4/3]
                      w-full shrink-0 overflow-hidden
                      rounded-xl bg-background
                      sm:w-40"
                  >
                    {post.images[0] && (
                      <Image
                        src={post.images[0].url}
                        alt={post.title}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 100vw, 160px"
                        className="object-cover"
                      />
                    )}
                  </div>

                  {/* Thông tin bài đăng */}

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge>
                        {postTypeLabels[post.type]}
                      </Badge>

                      <Badge
                        variant={
                          post.status === "completed"
                            ? "success"
                            : "default"
                        }
                      >
                        {getPostStatusLabel(post)}
                      </Badge>

                      {post.isHidden && (
                        <Badge variant="danger">
                          Đang bị ẩn
                        </Badge>
                      )}
                    </div>

                    <h2
                      className="text-lg font-bold
                        text-text"
                    >
                      {post.isHidden ? (
                        post.title
                      ) : (
                        <Link
                          href={`/posts/${post._id}`}
                          className="hover:text-primary"
                        >
                          {post.title}
                        </Link>
                      )}
                    </h2>

                    <p className="text-sm text-text-muted">
                      {getPetInfo(post)}
                    </p>

                    <p className="text-sm text-text-muted">
                      {getLocationLabel(
                        post.city,
                        post.area
                      )}
                    </p>

                    <p className="text-xs text-text-muted">
                      Ngày đăng:{" "}
                      {formatPostDate(post.createdAt)}
                    </p>
                  </div>

                  {/* Chỉnh sửa và xóa */}

                  <div
                    className="flex flex-wrap
                      items-center gap-3
                      sm:flex-col sm:items-end"
                  >
                    <Button
  variant={
    post.status === "active"
      ? "primary"
      : "outline"
  }
  disabled={isBusy}
  onClick={() => {
    setStatusTarget({
      post,
      service,
      nextStatus:
        post.status === "active"
          ? "completed"
          : "active",
    });
  }}
  className="max-w-full whitespace-normal text-center"
>
  {statusActionLabels[post.type][post.status]}
</Button>
                    <Link
                      href={`/posts/${post._id}/edit`}
                      className="inline-flex items-center
                        gap-2 rounded-button border
                        border-border px-4 py-2.5
                        text-sm font-semibold
                        text-text hover:bg-primary-soft"
                    >
                      <Pencil
                        size={16}
                        aria-hidden="true"
                      />
                      Chỉnh sửa
                    </Link>

                    <Button
                      variant="danger"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(post)}
                    >
                      <Trash2
                        size={16}
                        aria-hidden="true"
                      />
                      Xóa bài
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Phân trang */}

          <div className="mt-8">
            <Pagination
              page={page}
              totalPages={
                current.response.data.totalPages
              }
              onPageChange={(nextPage) => {
                if (!isBusy) {
                    setPage(nextPage);
                    }
              }}
            />
          </div>
        </>
      )}

      {/* Popup xác nhận xóa */}

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={closeDeleteDialog}
        title="Xác nhận xóa bài đăng"
        message={
          `Bạn có chắc chắn muốn xóa bài đăng "${
            deleteTarget?.title ?? ""
          }" không? Bài đăng sẽ không còn hiển thị.`
        }
        confirmLabel="Xóa bài"
        cancelLabel="Hủy"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />

      {/* Popup xác nhận cập nhật trạng thái */}

<ConfirmDialog
  isOpen={currentStatusTarget !== null}
  onClose={closeStatusDialog}
  title={
    currentStatusTarget?.nextStatus === "completed"
      ? "Xác nhận hoàn thành bài đăng"
      : "Xác nhận mở lại bài đăng"
  }
  message={
    currentStatusTarget
      ? `Bạn có chắc chắn muốn chuyển bài đăng "${
          currentStatusTarget.post.title
        }" sang trạng thái "${
          getPostStatusLabel({
            ...currentStatusTarget.post,
            status: currentStatusTarget.nextStatus,
          })
        }" không?`
      : ""
  }
  confirmLabel={
    currentStatusTarget?.nextStatus === "completed"
      ? "Hoàn thành"
      : "Mở lại"
  }
  cancelLabel="Hủy"
  isLoading={isUpdatingStatus}
  onConfirm={handleUpdateStatus}
/>
    </main>
  );
}