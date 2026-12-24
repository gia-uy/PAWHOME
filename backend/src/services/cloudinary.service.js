import { randomUUID } from "node:crypto";

import { getCloudinary } from "../config/cloudinary.js";

import {
  detectImageFormat,
  MAX_IMAGE_SIZE,
  UPLOAD_PURPOSES,
} from "../validators/upload.validator.js";

const ALLOWED_FORMATS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
];

const ACCESS_TTL_SECONDS = 5 * 60;

function getDeliveryType(purpose) {
  if (!UPLOAD_PURPOSES.includes(purpose)) {
    throw new Error("Invalid upload purpose");
  }

  return purpose === "chat"
    ? "authenticated"
    : "upload";
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeFormat(format) {
  return format === "jpeg" ? "jpg" : format;
}

function assertPublicId(publicId) {
  if (
    typeof publicId !== "string" ||
    !publicId.trim()
  ) {
    throw new Error("Invalid Cloudinary public ID");
  }
}

export function createCloudinaryService({
  getClient = getCloudinary,
  now = Date.now,
} = {}) {

  // Xoa tai nguyen theo delivery type.
  async function destroyResource(
    client,
    publicId,
    type
  ) {
    const result = await client.uploader.destroy(
      publicId,
      {
        resource_type: "image",
        type,
        invalidate: true,
      }
    );

    if (
      result?.result !== "ok" &&
      result?.result !== "not found"
    ) {
      throw new Error("Cloudinary deletion failed");
    }

    return true;
  }

  // Upload anh len Cloudinary.
  async function uploadCloudinaryImage({
    buffer,
    purpose,
  }) {
    const type = getDeliveryType(purpose);

    const detectedFormat = detectImageFormat(buffer);

    if (
      !detectedFormat ||
      buffer.length > MAX_IMAGE_SIZE
    ) {
      throw new Error("Invalid image buffer");
    }

    const client = getClient();

    const publicId =
      `pawhome/${purpose}/${randomUUID()}`;

    const result = await new Promise(
      (resolve, reject) => {
        const stream = client.uploader.upload_stream(
          {
            resource_type: "image",
            type,
            public_id: publicId,
            overwrite: false,
            allowed_formats: ALLOWED_FORMATS,
          },

          (error, uploaded) => {
            if (error) {
              return reject(
                new Error("Cloudinary upload failed")
              );
            }

            return resolve(uploaded);
          }
        );

        stream.on("error", () => {
          reject(new Error("Cloudinary upload failed"));
        });

        stream.end(buffer);
      }
    );

    // Xac nhan metadata do Cloudinary tra ve.
    const validResult =
      result?.public_id === publicId &&
      result.resource_type === "image" &&
      result.type === type &&
      ALLOWED_FORMATS.includes(result.format) &&
      normalizeFormat(result.format) === detectedFormat &&
      isPositiveInteger(result.bytes) &&
      result.bytes <= MAX_IMAGE_SIZE &&
      isPositiveInteger(result.width) &&
      isPositiveInteger(result.height) &&
      (
        purpose === "chat" ||
        isHttpsUrl(result.secure_url)
      );

    if (!validResult) {
      // Don dep tai nguyen vua upload neu co the.
      if (result?.public_id === publicId) {
        try {
          const actualType = [
            "upload",
            "private",
            "authenticated",
          ].includes(result.type)
            ? result.type
            : type;

          await destroyResource(
            client,
            publicId,
            actualType
          );
        } catch {
          console.error(
            "[cloudinary] Invalid upload cleanup failed."
          );
        }
      }

      throw new Error(
        "Cloudinary returned invalid image metadata"
      );
    }

    return {
      publicId: result.public_id,

      // Khong luu URL delivery cua anh chat.
      url: purpose === "chat"
        ? null
        : result.secure_url,

      format: result.format,
      size: result.bytes,
      width: result.width,
      height: result.height,
    };
  }

  // Xoa anh khoi Cloudinary.
  async function destroyCloudinaryImage({
    publicId,
    purpose,
  }) {
    assertPublicId(publicId);

    const type = getDeliveryType(purpose);

    return destroyResource(
      getClient(),
      publicId,
      type
    );
  }

  // Tao URL truy cap anh chat trong 5 phut.
  function createChatImageAccess({
    publicId,
    format,
  }) {
    assertPublicId(publicId);

    if (!ALLOWED_FORMATS.includes(format)) {
      throw new Error("Invalid image format");
    }

    const expiresAtSeconds =
      Math.floor(now() / 1000) +
      ACCESS_TTL_SECONDS;

    const client = getClient();

    const url = client.utils.private_download_url(
      publicId,
      format,
      {
        resource_type: "image",
        type: "authenticated",
        expires_at: expiresAtSeconds,
        attachment: false,
      }
    );

    if (!isHttpsUrl(url)) {
      throw new Error("Invalid private download URL");
    }

    return {
      url,
      expiresAt: new Date(
        expiresAtSeconds * 1000
      ).toISOString(),
    };
  }

  return {
    uploadCloudinaryImage,
    destroyCloudinaryImage,
    createChatImageAccess,
  };
}

export const {
  uploadCloudinaryImage,
  destroyCloudinaryImage,
  createChatImageAccess,
} = createCloudinaryService();