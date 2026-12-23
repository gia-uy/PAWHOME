"use client";

/**
 * PawHome - Admin Content List
 * Contract v1.4, TV1-12 (Uy).
 */

import {
  useEffect,
  useState,
} from "react";

import type {
  ApiResponse,
  Paged,
} from "@/types/post";

type PageQuery = {
  page?: number;
  limit?: number;
};

type LoadList<T, Q> = (
  query: Q,
  signal?: AbortSignal
) => Promise<ApiResponse<Paged<T>>>;

interface LoadedResult<T, Q> {
  query: Q;
  load: LoadList<T, Q>;
  revision: number;
  response: ApiResponse<Paged<T>>;
}

export function useAdminContentList<
  T,
  Q extends PageQuery,
>(
  query: Q,
  load: LoadList<T, Q>,
  onPageChange: (page: number) => void
) {
  const [revision, setRevision] = useState(0);

  const [loaded, setLoaded] =
    useState<LoadedResult<T, Q> | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      let response: ApiResponse<Paged<T>>;

      try {
        response = await load(
          query,
          controller.signal
        );
      } catch {
        response = {
          success: false,
          data: null,
          code: "INTERNAL_ERROR",
          message: "Không thể tải danh sách.",
          errors: [],
        };
      }

      if (controller.signal.aborted) return;

      // Trở về trang hợp lệ nếu vừa xóa
      // bản ghi cuối cùng của một trang.
      if (response.success) {
        const lastPage = Math.max(
          1,
          response.data.totalPages
        );

        if ((query.page ?? 1) > lastPage) {
          onPageChange(lastPage);
          return;
        }
      }

      setLoaded({
        query,
        load,
        revision,
        response,
      });
    }

    void loadData();

    return () => controller.abort();
  }, [
    query,
    load,
    revision,
    onPageChange,
  ]);

  const current =
    loaded?.query === query &&
    loaded.load === load &&
    loaded.revision === revision
      ? loaded.response
      : null;

  return {
    data: current?.success
      ? current.data
      : null,

    error: current?.success === false
      ? current
      : null,

    isLoading: current === null,

    reload: () => {
      setRevision((value) => value + 1);
    },
  };
}