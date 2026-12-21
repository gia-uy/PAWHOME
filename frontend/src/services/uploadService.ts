import {
  isAxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";

import { apiClient, directApiClient } from "@/lib/apiClient";

import type {
  ApiSuccess,
  ApiFailure,
  ApiValidationError,
} from "@/types/post";

import type {
  UploadPurpose,
  UploadDto,
  UploadAccessDto,
  DeletePendingImageDto,
} from "@/types/upload";

// Kiểu kết quả tương thích với ApiResult
// trong hợp đồng chung v1.4.
export type UploadApiResult<T> =
  | ApiSuccess<T>
  | (
      ApiFailure & {
        errors: ApiValidationError[];
      }
    );

// ============================================
// 1. SERVICE INTERFACE
// ============================================

export interface UploadService {
  uploadImage(
    file: File,
    purpose: UploadPurpose
  ): Promise<UploadApiResult<UploadDto>>;

  getImageAccess(
    imageId: string
  ): Promise<UploadApiResult<UploadAccessDto>>;

  deletePendingImage(
    imageId: string
  ): Promise<UploadApiResult<DeletePendingImageDto>>;
}

interface UploadServiceOptions {
  apiClient: AxiosInstance;
  directApiClient: AxiosInstance;

  uploadsPath: string;
  directUploadsPath?: string;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// ============================================
// 2. CHUẨN HÓA API ERROR
// ============================================

function failure(
  code: string,
  message: string,
  errors: ApiValidationError[] = []
): ApiFailure & {
  errors: ApiValidationError[];
} {
  return {
    success: false,
    data: null,
    message,
    code,
    errors,
  };
}

function normalizeErrors(
  value: unknown
): ApiValidationError[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is ApiValidationError =>
      item !== null &&
      typeof item === "object" &&
      typeof item.field === "string" &&
      typeof item.message === "string"
  );
}

function readApiFailure(data: unknown) {
  if (
    data === null ||
    typeof data !== "object"
  ) {
    return null;
  }

  const result = data as Record<string, unknown>;

  if (
    result.success !== false ||
    result.data !== null ||
    typeof result.message !== "string" ||
    typeof result.code !== "string"
  ) {
    return null;
  }

  return failure(
    result.code,
    result.message,
    normalizeErrors(result.errors)
  );
}

function invalidImageId() {
  return failure(
    "VALIDATION_ERROR",
    "ID ảnh không hợp lệ.",
    [
      {
        field: "imageId",
        message: "ID ảnh không hợp lệ.",
      },
    ]
  );
}

// ============================================
// 3. CREATE UPLOAD SERVICE
// ============================================

export function createUploadService({
  apiClient,
  directApiClient,
  uploadsPath,
  directUploadsPath = uploadsPath,
}: UploadServiceOptions): UploadService {
  const path = uploadsPath.replace(/\/+$/, "");

  const directPath =
    directUploadsPath.replace(/\/+$/, "");

  // Chuẩn hóa kết quả Axios theo API Contract.
  async function execute<T>(
    request: () => Promise<AxiosResponse<unknown>>
  ): Promise<UploadApiResult<T>> {
    try {
      const response = await request();

      const data = response.data;

      if (
        data !== null &&
        typeof data === "object"
      ) {
        const result =
          data as Record<string, unknown>;

        if (
          response.status >= 200 &&
          response.status < 300 &&
          result.success === true &&
          result.data !== null &&
          result.data !== undefined &&
          typeof result.message === "string"
        ) {
          return {
            success: true,
            data: result.data as T,
            message: result.message,
          };
        }
      }

      const apiError = readApiFailure(data);

      if (apiError) {
        return apiError;
      }

      return failure(
        "INTERNAL_ERROR",
        "Phản hồi từ máy chủ không hợp lệ."
      );

    } catch (error) {
      if (isAxiosError(error)) {
        const apiError = readApiFailure(
          error.response?.data
        );

        if (apiError) {
          return apiError;
        }

        if (!error.response) {
          return failure(
            "NETWORK_ERROR",
            "Không thể kết nối đến máy chủ. Vui lòng thử lại."
          );
        }
      }

      return failure(
        "INTERNAL_ERROR",
        "Đã xảy ra lỗi. Vui lòng thử lại."
      );
    }
  }

  // ============================================
  // 4. POST /api/uploads/image
  // ============================================

  async function uploadImage(
    file: File,
    purpose: UploadPurpose
  ): Promise<UploadApiResult<UploadDto>> {
    const form = new FormData();

    form.append(
      "image",
      file,
      file.name
    );

    form.append(
      "purpose",
      purpose
    );

    // Upload file sử dụng directApiClient.
    // Để trình duyệt tự tạo multipart boundary.
    return execute<UploadDto>(
      () => directApiClient.post(
        `${directPath}/image`,
        form,
        {
          headers: {
            "Content-Type": null,
          },
        }
      )
    );
  }

  // ============================================
  // 5. GET /api/uploads/:id/access
  // ============================================

  async function getImageAccess(
    imageId: string
  ): Promise<UploadApiResult<UploadAccessDto>> {
    if (!OBJECT_ID.test(imageId)) {
      return invalidImageId();
    }

    const id = encodeURIComponent(imageId);

    return execute<UploadAccessDto>(
      () => apiClient.get(
        `${path}/${id}/access`
      )
    );
  }

  // ============================================
  // 6. DELETE /api/uploads/:id
  // ============================================

  async function deletePendingImage(
    imageId: string
  ): Promise<UploadApiResult<DeletePendingImageDto>> {
    if (!OBJECT_ID.test(imageId)) {
      return invalidImageId();
    }

    const id = encodeURIComponent(imageId);

    return execute<DeletePendingImageDto>(
      () => apiClient.delete(
        `${path}/${id}`
      )
    );
  }

  return {
    uploadImage,
    getImageAccess,
    deletePendingImage,
  };
}

// ============================================
// 7. KHỞI TẠO CLIENT KHI TÍCH HỢP
// ============================================

let configuredService: UploadService | null = createUploadService({
  apiClient,
  directApiClient,
  uploadsPath: "/uploads",
});

export function configureUploadService(
  options: UploadServiceOptions
): UploadService {
  configuredService =
    createUploadService(options);

  return configuredService;
}

function serviceNotConfigured() {
  return failure(
    "INTERNAL_ERROR",
    "Dịch vụ tải ảnh chưa được cấu hình."
  );
}

// ============================================
// 8. NAMED EXPORTS THEO HỢP ĐỒNG
// ============================================

export async function uploadImage(
  file: File,
  purpose: UploadPurpose
): Promise<UploadApiResult<UploadDto>> {
  if (!configuredService) {
    return serviceNotConfigured();
  }

  return configuredService.uploadImage(
    file,
    purpose
  );
}

export async function getImageAccess(
  imageId: string
): Promise<UploadApiResult<UploadAccessDto>> {
  if (!configuredService) {
    return serviceNotConfigured();
  }

  return configuredService.getImageAccess(
    imageId
  );
}

export async function deletePendingImage(
  imageId: string
): Promise<UploadApiResult<DeletePendingImageDto>> {
  if (!configuredService) {
    return serviceNotConfigured();
  }

  return configuredService.deletePendingImage(
    imageId
  );
}