import type { ApiResult } from "@/types/auth";
import type { UploadDto } from "@/types/upload";
import { uploadImage, getImageAccess, deletePendingImage } from "@/services/uploadService";

export type ChatUploadDto = { imageId: string; url: null; purpose: "chat"; status: "pending" | "attached" };
export type ChatImageAccess = { url: string; expiresAt: string };
export type ChatImageService = {
  uploadImage(file: File, purpose: "chat"): Promise<ApiResult<UploadDto>>;
  getImageAccess(imageId: string): Promise<ApiResult<ChatImageAccess>>;
  deletePendingImage(imageId: string): Promise<ApiResult<{ imageId: string; status: "deleted" }>>;
};

let configured: ChatImageService | null = { uploadImage, getImageAccess, deletePendingImage };
export function configureChatImageService(service: ChatImageService) { configured = service; }
const unavailable = <T>(): ApiResult<T> => ({ success: false, data: null, code: "UPLOAD_NOT_AVAILABLE", message: "Dịch vụ ảnh chat chưa được tích hợp.", errors: [] });
export const chatImageAdapter = {
  upload(file: File) { return configured ? configured.uploadImage(file, "chat") : Promise.resolve(unavailable<ChatUploadDto>()); },
  access(imageId: string) { return configured ? configured.getImageAccess(imageId) : Promise.resolve(unavailable<ChatImageAccess>()); },
  deletePending(imageId: string) { return configured ? configured.deletePendingImage(imageId) : Promise.resolve(unavailable<{ imageId: string; status: "deleted" }>()); },
};
