"use client";

import {
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import type { ReactNode } from "react";

import {
  Eye,
  Search,
  Trash2,
  ListFilter,
} from "lucide-react";

import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  useToast,
} from "@/components/ui";

import AdminPagination from "./AdminPagination";

import {
  useAdminContentList,
} from "@/hooks/useAdminContentList";

import {
  formatPostDate,
} from "@/lib/post-presentation";

import type {
  CommentDto,
} from "@/types/comment";

import type {
  AdminContentService,
  AdminCommentListQuery,
} from "@/types/adminContent";

interface AdminCommentsViewProps {
  service: AdminContentService;
  headerActions?: ReactNode;
}

const PAGE_SIZE = 5;

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const EMPTY_FILTERS = {
  keyword: "",
  postId: "",
  authorId: "",
};

const actionClass = `
  inline-flex items-center justify-center
  gap-1.5 rounded-lg px-2.5 py-2
  text-xs font-semibold transition-colors
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-primary
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

export default function AdminCommentsView({
  service,
  headerActions,
}: AdminCommentsViewProps) {
  const { toast } = useToast();

  const [draft, setDraft] = useState({
    ...EMPTY_FILTERS,
  });

  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
  });

  const [page, setPage] = useState(1);

  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState(false);

  const [detail, setDetail] =
    useState<CommentDto | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<CommentDto | null>(null);

  const [isDeleting, setIsDeleting] =
    useState(false);

  const mutationLock = useRef(false);

  // Tham số tải danh sách bình luận
  const query = useMemo<AdminCommentListQuery>(
    () => ({
      keyword: filters.keyword || undefined,
      postId: filters.postId || undefined,
      authorId: filters.authorId || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [filters, page]
  );

  const {
    data,
    error,
    isLoading,
    reload,
  } = useAdminContentList<
    CommentDto,
    AdminCommentListQuery
  >(
    query,
    service.listComments,
    setPage
  );

  const isAll =
    !filters.keyword &&
    !filters.postId &&
    !filters.authorId;

  const hasAdvancedFilters =
    Boolean(filters.postId || filters.authorId);

  // Áp dụng tìm kiếm và bộ lọc
  function applyFilters() {
    const next = {
      keyword: draft.keyword.trim(),

      postId: (
        showAdvancedFilters
          ? draft.postId
          : filters.postId
      ).trim().toLowerCase(),

      authorId: (
        showAdvancedFilters
          ? draft.authorId
          : filters.authorId
      ).trim().toLowerCase(),
    };

    if (
      next.postId &&
      !OBJECT_ID.test(next.postId)
    ) {
      toast({
        type: "error",
        message: "ID bài đăng không hợp lệ.",
      });

      return;
    }

    if (
      next.authorId &&
      !OBJECT_ID.test(next.authorId)
    ) {
      toast({
        type: "error",
        message: "ID người viết không hợp lệ.",
      });

      return;
    }

    setFilters(next);
    setPage(1);
  }

  // Đặt lại toàn bộ bộ lọc
  function resetFilters() {
    setDraft({ ...EMPTY_FILTERS });
    setFilters({ ...EMPTY_FILTERS });
    setPage(1);
    setShowAdvancedFilters(false);
  }

  // Lọc nhanh từ bình luận đang xem
  function filterFromDetail(
    field: "postId" | "authorId",
    value: string
  ) {
    const next = {
      ...EMPTY_FILTERS,
      [field]: value,
    };

    setDraft(next);
    setFilters(next);
    setPage(1);
    setShowAdvancedFilters(true);
    setDetail(null);
  }

  function closeDelete() {
    if (!mutationLock.current) {
      setDeleteTarget(null);
    }
  }

  // Xóa bình luận
  async function handleDelete() {
    if (
      !deleteTarget ||
      mutationLock.current
    ) {
      return;
    }

    mutationLock.current = true;
    setIsDeleting(true);

    try {
      const result = await service.deleteComment(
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
        message:
          result.data.deletedCount > 1
            ? `Đã xóa ${result.data.deletedCount} bình luận.`
            : "Đã xóa bình luận.",
      });

      setDeleteTarget(null);
      reload();
    } catch {
      toast({
        type: "error",
        message:
          "Không thể xóa bình luận. Vui lòng thử lại.",
      });
    } finally {
      mutationLock.current = false;
      setIsDeleting(false);
    }
  }

  return (
    <section className="w-full min-w-0 space-y-6">

      {/* Tiêu đề trang */}
      <header className="flex flex-wrap items-start justify-between gap-4">
  <div className="min-w-0">
        <h1
          className="font-heading text-h2
            font-extrabold text-text"
        >
          Quản lý bình luận
        </h1>

        <p className="mt-1 text-sm text-text-muted">
          Xem và xóa bình luận spam,
          xúc phạm hoặc lừa đảo.
        </p>
        </div>

  {headerActions}
</header>

      <div
        className="overflow-hidden
          rounded-[20px] border border-border
          bg-card"
      >

        {/* Thanh tìm kiếm và bộ lọc */}
        <form
          className="flex flex-wrap items-center
            gap-3 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters();
          }}
        >
          <div
            className="relative w-full
              max-w-[360px]"
          >
            <button
              type="submit"
              aria-label="Tìm kiếm bình luận"
              disabled={isDeleting}
              className="absolute left-3 top-1/2
                -translate-y-1/2
                text-text-muted
                hover:text-primary-dark"
            >
              <Search size={18} />
            </button>

            <Input
              type="search"
              aria-label="Nội dung bình luận"
              placeholder="Tìm nội dung bình luận..."
              maxLength={100}
              value={draft.keyword}
              disabled={isDeleting}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  keyword: event.target.value,
                }))
              }
              className="bg-background pl-10"
            />
          </div>

          {/* Tất cả bình luận */}
          <button
            type="button"
            aria-pressed={isAll}
            disabled={isDeleting}
            onClick={resetFilters}
            className={`inline-flex items-center
              gap-2 rounded-full border px-3.5
              py-2 text-xs transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-primary ${
                isAll
                  ? "border-text bg-text text-white"
                  : "border-border bg-card text-text"
              }`}
          >
            Tất cả

            {isAll && data && (
              <span
                className="rounded-full
                  bg-primary-dark px-2 py-0.5
                  text-[11px] text-white"
              >
                {data.total.toLocaleString("vi-VN")}
              </span>
            )}
          </button>

          {/* Nút mở bộ lọc nâng cao */}
          <button
            type="button"
            disabled={isDeleting}
            aria-expanded={showAdvancedFilters}
            aria-controls="admin-comment-filters"
            onClick={() =>
              setShowAdvancedFilters(
                (value) => !value
              )
            }
            className={`inline-flex items-center
              gap-2 rounded-full border px-4 py-2
              text-xs transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-primary
              disabled:opacity-50 ${
                hasAdvancedFilters
                  ? "border-text bg-text text-white"
                  : "border-border bg-card text-text"
              }`}
          >
            <ListFilter size={15} />

            Lọc nâng cao
          </button>

          {/* Bộ lọc ID thu gọn */}
          <div
            id="admin-comment-filters"
            className={
              showAdvancedFilters
                ? "flex w-full flex-wrap items-end gap-3 border-t border-border pt-4"
                : "hidden"
            }
          >
            <div className="w-full sm:w-64">
              <Input
                label="ID bài đăng"
                placeholder="Nhập ID bài đăng"
                value={draft.postId}
                disabled={isDeleting}
                maxLength={24}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    postId: event.target.value,
                  }))
                }
                className="bg-background"
              />
            </div>

            <div className="w-full sm:w-64">
              <Input
                label="ID người viết"
                placeholder="Nhập ID người viết"
                value={draft.authorId}
                disabled={isDeleting}
                maxLength={24}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    authorId: event.target.value,
                  }))
                }
                className="bg-background"
              />
            </div>

            <Button
              type="submit"
              variant="outline"
              disabled={isDeleting}
            >
              Áp dụng
            </Button>
          </div>
        </form>

        {/* Trạng thái tải danh sách */}
        {isLoading && (
          <div
            role="status"
            className="p-12 text-center
              text-sm text-text-muted"
          >
            Đang tải danh sách bình luận...
          </div>
        )}

        {/* Trạng thái lỗi */}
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

        {/* Bảng quản lý bình luận */}
        {data && (
          <>
            <div className="overflow-x-auto">
              <table
                className="w-full min-w-[850px]
                  text-left text-[13px]"
              >
                <thead
                  className="bg-background
                    text-[11px] font-semibold
                    uppercase text-text-muted"
                >
                  <tr>
                    <th className="w-[36%] px-5 py-3">
                      Bình luận
                    </th>

                    <th className="px-3 py-3">
                      Người viết
                    </th>

                    <th className="px-3 py-3">
                      Bài đăng
                    </th>

                    <th className="px-3 py-3">
                      Thời gian
                    </th>

                    <th className="px-3 py-3">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {data.items.map((comment) => (
                    <tr
                      key={comment._id}
                      className="border-b border-border/30
                        last:border-b-0
                        even:bg-background/50
                        hover:bg-background"
                    >

                      {/* Nội dung bình luận */}
                      <td className="px-5 py-4">
                        <p
                          className="line-clamp-2
                            break-words text-text"
                        >
                          {comment.content}
                        </p>

                        {comment.parentId ? (
                          <p
                            className="mt-1 text-[11px]
                              text-text-muted"
                          >
                            Phản hồi
                          </p>
                        ) : (
                          comment.replyCount > 0 && (
                            <p
                              className="mt-1 text-[11px]
                                text-text-muted"
                            >
                              {comment.replyCount} phản hồi
                            </p>
                          )
                        )}
                      </td>

                      {/* Người viết */}
                      <td className="px-3 py-4">
                        <div
                          className="flex items-center
                            gap-2.5"
                        >
                          <Avatar
                            name={comment.author.name}
                            src={comment.author.avatarUrl}
                            size="md"
                          />

                          <span className="font-bold">
                            {comment.author.name}
                          </span>
                        </div>
                      </td>

                      {/* Bài đăng liên quan */}
                      <td className="px-3 py-4">
                        <Link
                          href={`/posts/${encodeURIComponent(
                            comment.postId
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={comment.postId}
                          className="whitespace-nowrap
                            text-primary hover:underline"
                        >
                          Bài đăng #{comment.postId.slice(-8)}
                        </Link>
                      </td>

                      {/* Ngày đăng */}
                      <td
                        className="whitespace-nowrap
                          px-3 py-4 text-text"
                      >
                        {formatPostDate(comment.createdAt)}
                      </td>

                      {/* Nút xem và xóa */}
                      <td className="px-3 py-4">
                        <div
                          className="flex items-center
                            gap-2 whitespace-nowrap"
                        >
                          <button
                            type="button"
                            title="Xem bình luận"
                            aria-label="Xem bình luận"
                            disabled={isDeleting}
                            onClick={() =>
                              setDetail(comment)
                            }
                            className={`${actionClass}
                              bg-background`}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() =>
                              setDeleteTarget(comment)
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

                  {/* Danh sách rỗng */}
                  {data.items.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-12 text-center
                          text-sm text-text-muted"
                      >
                        Không tìm thấy bình luận phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang */}
            <AdminPagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              totalPages={data.totalPages}
              itemLabel="bình luận"
              disabled={isDeleting}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Modal xem chi tiết bình luận */}
      <Modal
        isOpen={detail !== null}
        onClose={() => setDetail(null)}
        title="Chi tiết bình luận"
      >
        {detail && (
          <div
            className="max-h-[65vh] space-y-4
              overflow-y-auto"
          >

            {/* Thông tin người viết */}
            <div className="flex items-center gap-3">
              <Avatar
                name={detail.author.name}
                src={detail.author.avatarUrl}
              />

              <div>
                <p className="font-bold">
                  {detail.author.name}
                </p>

                <p className="text-xs text-text-muted">
                  {formatPostDate(detail.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge>
                {detail.parentId
                  ? "Phản hồi"
                  : "Bình luận gốc"}
              </Badge>

              {detail.isEdited && (
                <Badge variant="default">
                  Đã chỉnh sửa
                </Badge>
              )}
            </div>

            {/* Nội dung đầy đủ */}
            <p
              className="whitespace-pre-wrap
                break-words rounded-card
                bg-background p-4 text-sm
                leading-6"
            >
              {detail.content}
            </p>

            {detail.replyToUser && (
              <p className="text-sm text-text-muted">
                Trả lời: {detail.replyToUser.name}
              </p>
            )}

            {/* Thông tin liên quan */}
            <div
              className="space-y-3 border-t
                border-border pt-4"
            >
              <div
                className="flex flex-wrap items-center
                  justify-between gap-2 text-sm"
              >
                <span className="text-text-muted">
                  Bài đăng liên quan
                </span>

                <Link
                  href={`/posts/${encodeURIComponent(
                    detail.postId
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold
                    text-primary hover:underline"
                >
                  Xem bài đăng
                </Link>
              </div>

              {!detail.parentId && (
                <div
                  className="flex items-center
                    justify-between text-sm"
                >
                  <span className="text-text-muted">
                    Số phản hồi
                  </span>

                  <strong>
                    {detail.replyCount}
                  </strong>
                </div>
              )}
            </div>

            {/* Lọc bình luận nhanh */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  filterFromDetail(
                    "postId",
                    detail.postId
                  )
                }
              >
                Lọc theo bài đăng
              </Button>

              <Button
                variant="outline"
                onClick={() =>
                  filterFromDetail(
                    "authorId",
                    detail.authorId
                  )
                }
              >
                Lọc theo người viết
              </Button>
            </div>

            {/* Thông tin ID được thu gọn */}
            <details
              className="rounded-input
                bg-background p-3 text-xs
                text-text-muted"
            >
              <summary
                className="cursor-pointer
                  font-semibold text-text-muted"
              >
                Thông tin kỹ thuật
              </summary>

              <div
                className="mt-3 space-y-2
                  break-all"
              >
                <p>ID bình luận: {detail._id}</p>
                <p>ID bài đăng: {detail.postId}</p>
                <p>ID người viết: {detail.authorId}</p>
              </div>
            </details>
          </div>
        )}
      </Modal>

      {/* Xác nhận xóa cứng bình luận */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={closeDelete}
        title="Xóa bình luận"
        message={
          deleteTarget?.parentId
            ? "Bạn có chắc muốn xóa phản hồi này? Thao tác không thể hoàn tác."
            : "Bạn có chắc muốn xóa bình luận này và toàn bộ phản hồi thuộc bình luận? Thao tác không thể hoàn tác."
        }
        confirmLabel="Xóa bình luận"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </section>
  );
}