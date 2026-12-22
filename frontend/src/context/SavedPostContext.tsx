"use client";

/**
 * PawHome - SavedPost UI state
 * Contract v1.4, TV1-09 (Uy).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type {
  ApiFailure,
  ApiResponse,
} from "@/types/post";

import type {
  SavedPostService,
  SavedPostStatusDto,
} from "@/types/savedPost";

export interface SavedPostEntry {
  isSaved: boolean | null;
  pending: boolean;
  error: string | null;
}

interface SavedPostContextValue {
  viewerId: string | null;
  isAuthLoading: boolean;
  service: SavedPostService;
  entries: Record<string, SavedPostEntry>;
  revision: number;

  loadStatus(
    postId: string,
    retry?: boolean,
  ): Promise<void>;

  toggleSaved(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>>;
}

interface SavedPostProviderProps {
  children: ReactNode;
  service: SavedPostService;
  viewerId: string | null;
  isAuthLoading?: boolean;
}

const SavedPostContext =
  createContext<SavedPostContextValue | null>(null);

// Chuẩn hóa phản hồi lỗi

function failure(
  code: string,
  message: string,
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
  };
}

// Đặt lại trạng thái khi thay đổi tài khoản

export function SavedPostProvider(
  props: SavedPostProviderProps,
) {
  return (
    <SavedPostSession
      key={props.viewerId ?? "guest"}
      {...props}
    />
  );
}

function SavedPostSession({
  children,
  service,
  viewerId,
  isAuthLoading = false,
}: SavedPostProviderProps) {
  const [entries, setEntries] = useState<
    Record<string, SavedPostEntry>
  >({});

  const [revision, setRevision] = useState(0);

  // Ngăn nhiều bookmark gửi yêu cầu trùng nhau

  const entriesRef = useRef(
    new Map<string, SavedPostEntry>(),
  );

  const readRequests = useRef(
    new Map<string, AbortController>(),
  );

  const updateEntry = useCallback(
    (postId: string, entry: SavedPostEntry) => {
      entriesRef.current.set(postId, entry);

      setEntries((current) => ({
        ...current,
        [postId]: entry,
      }));
    },
    [],
  );

  // Hủy các request đọc khi provider unmount

  useEffect(() => {
    const requests = readRequests.current;

    return () => {
      requests.forEach((request) => request.abort());
      requests.clear();
    };
  }, []);

  // Kiểm tra trạng thái lưu bài đăng

  const loadStatus = useCallback(
    async (postId: string, retry = false) => {
      if (!viewerId || isAuthLoading) return;

      const current = entriesRef.current.get(postId);

      if (
        current?.pending ||
        (current && current.isSaved !== null) ||
        (current?.error && !retry)
      ) {
        return;
      }

      const controller = new AbortController();

      readRequests.current.set(postId, controller);

      updateEntry(postId, {
        isSaved: null,
        pending: true,
        error: null,
      });

      try {
        const result = await service.getSavedPostStatus(
          postId,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (!result.success) {
          updateEntry(postId, {
            isSaved: null,
            pending: false,
            error: result.message,
          });

          return;
        }

        updateEntry(postId, {
          isSaved: result.data.isSaved,
          pending: false,
          error: null,
        });
      } catch {
        if (!controller.signal.aborted) {
          updateEntry(postId, {
            isSaved: null,
            pending: false,
            error: "Không thể kiểm tra trạng thái lưu bài.",
          });
        }
      } finally {
        if (
          readRequests.current.get(postId) === controller
        ) {
          readRequests.current.delete(postId);
        }
      }
    },
    [service, viewerId, isAuthLoading, updateEntry],
  );

  // Lưu hoặc bỏ lưu bài đăng

  const toggleSaved = useCallback(
    async (
      postId: string,
    ): Promise<ApiResponse<SavedPostStatusDto>> => {
      if (!viewerId) {
        return failure(
          "UNAUTHORIZED",
          "Vui lòng đăng nhập.",
        );
      }

      const current = entriesRef.current.get(postId);

      if (
        isAuthLoading ||
        !current ||
        current.pending ||
        current.isSaved === null
      ) {
        return failure(
          "CONFLICT",
          "Vui lòng chờ tải trạng thái lưu bài.",
        );
      }

      const wasSaved = current.isSaved;

      updateEntry(postId, {
        isSaved: wasSaved,
        pending: true,
        error: null,
      });

      try {
        const result = wasSaved
          ? await service.unsavePost(postId)
          : await service.savePost(postId);

        // Giữ nguyên trạng thái nếu thao tác thất bại

        if (!result.success) {
          updateEntry(postId, {
            isSaved: wasSaved,
            pending: false,
            error: null,
          });

          return result;
        }

        updateEntry(postId, {
          isSaved: result.data.isSaved,
          pending: false,
          error: null,
        });

        // Thông báo để trang /saved cập nhật danh sách

        setRevision((value) => value + 1);

        return result;
      } catch {
        updateEntry(postId, {
          isSaved: wasSaved,
          pending: false,
          error: null,
        });

        return failure(
          "INTERNAL_ERROR",
          wasSaved
            ? "Không thể bỏ lưu bài đăng. Vui lòng thử lại."
            : "Không thể lưu bài đăng. Vui lòng thử lại.",
        );
      }
    },
    [service, viewerId, isAuthLoading, updateEntry],
  );

  const value = useMemo(
    () => ({
      viewerId,
      isAuthLoading,
      service,
      entries,
      revision,
      loadStatus,
      toggleSaved,
    }),
    [
      viewerId,
      isAuthLoading,
      service,
      entries,
      revision,
      loadStatus,
      toggleSaved,
    ],
  );

  return (
    <SavedPostContext.Provider value={value}>
      {children}
    </SavedPostContext.Provider>
  );
}

export function useSavedPosts() {
  return useContext(SavedPostContext);
}