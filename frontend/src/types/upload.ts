/**
 * PawHome - Upload Types
 * Contract: v1.4
 */

export type UploadPurpose =
  | "post"
  | "avatar"
  | "chat";

export type UploadFormat =
  | "jpg"
  | "jpeg"
  | "png"
  | "webp";

export type UploadStatus =
  | "pending"
  | "attached"
  | "deleted";

export interface UploadDto {
  imageId: string;
  url: string | null;
  publicId: string;
  purpose: UploadPurpose;
  format: UploadFormat;
  size: number;
  width: number;
  height: number;
  status: UploadStatus;
}

export interface UploadAccessDto {
  url: string;
  expiresAt: string;
}

export interface DeletePendingImageDto {
  imageId: string;
  status: "deleted";
}