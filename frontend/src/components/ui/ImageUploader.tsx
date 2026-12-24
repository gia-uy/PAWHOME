"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import {
  ImagePlus,
  ImageOff,
  X,
} from "lucide-react";

import Button from "./Button";

import type {
  UploadDto,
  UploadPurpose,
} from "@/types/upload";

import {
  uploadImage,
  deletePendingImage,
  type UploadService,
} from "@/services/uploadService";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

type ImageUploadService = Pick<
  UploadService,
  "uploadImage" | "deletePendingImage"
>;

const defaultService: ImageUploadService = {
  uploadImage,
  deletePendingImage,
};

export interface ImageUploaderProps {
  purpose: UploadPurpose;
  maxFiles: number;

  // Bố cục riêng cho cột ảnh hẹp của PetForm.
  layout?: "default" | "post-form";

  value: UploadDto[];
onChange: (items: UploadDto[]) => void;

// Ảnh có sẵn trong bài đăng.
existingImages?: Pick<
  UploadDto,
  "imageId" | "url"
>[];

onRemoveExisting?: (imageId: string) => void;

  disabled?: boolean;
  error?: string;

  // Báo trạng thái để form cha khóa submit.
  onBusyChange?: (busy: boolean) => void;

  // Cho phép truyền Mock Service khi kiểm thử.
  service?: ImageUploadService;
}

interface ActivePreview {
  name: string;
  url: string;
}

// ============================================
// 1. KIỂM TRA FILE
// ============================================

function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `${file.name}: Chỉ hỗ trợ JPG, JPEG, PNG và WebP.`;
  }

  if (file.size === 0) {
    return `${file.name}: File ảnh không hợp lệ.`;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return `${file.name}: Dung lượng ảnh không được vượt quá 5 MB.`;
  }

  return null;
}

// ============================================
// 2. COMPONENT HIỂN THỊ ẢNH
// ============================================

function ImagePreview({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="flex h-full w-full flex-col
          items-center justify-center gap-2
          bg-primary-soft p-2 text-center"
      >
        <ImageOff
          size={28}
          className="text-text-muted"
          aria-hidden="true"
        />

        <span className="text-xs text-text-muted">
          Không thể xem trước ảnh
        </span>
      </div>
    );
  }

  return (
    // Blob URL và URL ảnh động được dùng cho preview.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

// ============================================
// 3. IMAGE UPLOADER
// ============================================

export function ImageUploader({
  purpose,
  maxFiles,
  layout = "default",
  value,
  onChange,
  existingImages = [],
  onRemoveExisting,
  disabled = false,
  error,
  onBusyChange,
  service = defaultService,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const busyRef = useRef(false);
  const mountedRef = useRef(false);

  const previewUrls = useRef(
    new Set<string>()
  );

  const [busy, setBusy] = useState(false);

  const [activePreview, setActivePreview] =
    useState<ActivePreview | null>(null);

  const [localPreviews, setLocalPreviews] =
    useState<Record<string, string>>({});

  const [localErrors, setLocalErrors] =
    useState<string[]>([]);

  const purposeLimit = purpose === "post" ? 5 : 1;

  const limit = Math.min(
    purposeLimit,
    Math.max(
      0,
      Number.isFinite(maxFiles)
        ? Math.floor(maxFiles)
        : purposeLimit
    )
  );

  const imageCount =
  existingImages.length + value.length;

const remaining = Math.max(
  0,
  limit - imageCount
);

// Kết hợp ảnh cũ và ảnh mới để hiển thị.
const displayItems = [
  ...existingImages.map((item) => ({
    imageId: item.imageId,
    url: purpose === "chat"
      ? null
      : item.url,

    isExisting: true,
    upload: null,
  })),

  ...value.map((item) => ({
    imageId: item.imageId,
    url: item.purpose === "chat"
      ? null
      : item.url,

    isExisting: false,
    upload: item,
  })),
];

  const locked = disabled || busy;
  const isPostFormLayout = purpose === "post" && layout === "post-form";

  // Dọn Blob URL khi component bị unmount.
  useEffect(() => {
    mountedRef.current = true;

    const urls = previewUrls.current;

    return () => {
      mountedRef.current = false;

      for (const url of urls) {
        URL.revokeObjectURL(url);
      }

      urls.clear();
    };
  }, []);

  function releasePreview(url: string) {
    if (previewUrls.current.has(url)) {
      URL.revokeObjectURL(url);
      previewUrls.current.delete(url);
    }
  }

  function startOperation() {
    if (disabled || busyRef.current) {
      return false;
    }

    busyRef.current = true;

    setBusy(true);
    setLocalErrors([]);

    onBusyChange?.(true);

    return true;
  }

  function finishOperation() {
    busyRef.current = false;

    if (mountedRef.current) {
      setBusy(false);
      setActivePreview(null);
    }

    onBusyChange?.(false);
  }

  // ============================================
  // 4. CHỌN VÀ UPLOAD ẢNH
  // ============================================

  async function handleFiles(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(
      event.target.files ?? []
    );

    // Cho phép chọn lại cùng một file.
    event.target.value = "";

    if (
      files.length === 0 ||
      disabled ||
      busyRef.current
    ) {
      return;
    }

    setLocalErrors([]);

    if (files.length > remaining) {
      setLocalErrors([
        `Bạn chỉ có thể thêm tối đa ${remaining} ảnh.`,
      ]);

      return;
    }

    const validationErrors = files
      .map(validateFile)
      .filter(
        (message): message is string =>
          message !== null
      );

    if (validationErrors.length > 0) {
      setLocalErrors(validationErrors);

      return;
    }

    if (!startOperation()) {
      return;
    }

    let nextItems = [...value];

    const failedUploads: string[] = [];

    try {
      // Upload tuần tự, một file mỗi request.
      for (const file of files) {
        if (!mountedRef.current) {
          break;
        }

        const previewUrl =
          URL.createObjectURL(file);

        previewUrls.current.add(previewUrl);

        // Hiển thị ảnh local ngay khi bắt đầu upload.
        setActivePreview({
          name: file.name,
          url: previewUrl,
        });

        let keepPreview = false;

        try {
          const result = await service.uploadImage(
            file,
            purpose
          );

          if (!result.success) {
            failedUploads.push(
              `${file.name}: ${result.message}`
            );

            continue;
          }

          const item = result.data;

          // Chỉ nhận ảnh đúng purpose, trạng thái pending
          // và imageId hợp lệ.
          if (
            !item ||
            item.purpose !== purpose ||
            item.status !== "pending" ||
            !/^[0-9a-fA-F]{24}$/.test(item.imageId)
          ) {
            failedUploads.push(
              `${file.name}: Dữ liệu ảnh trả về không hợp lệ.`
            );

            continue;
          }

          // Không thêm trùng imageId.
          if (
  nextItems.some(
    (existing) =>
      existing.imageId === item.imageId
  ) ||
  existingImages.some(
    (existing) =>
      existing.imageId === item.imageId
  )
) {
            failedUploads.push(
              `${file.name}: Ảnh đã tồn tại.`
            );

            continue;
          }

          // Nếu người dùng rời trang trong lúc upload,
          // cố gắng dọn ảnh pending vừa tải lên.
          if (!mountedRef.current) {
            try {
              await service.deletePendingImage(
                item.imageId
              );
            } catch {
              // Cleanup thất bại sẽ cần xử lý sau.
            }

            break;
          }

          setLocalPreviews((current) => ({
            ...current,
            [item.imageId]: previewUrl,
          }));

          keepPreview = true;

          nextItems = [
            ...nextItems,
            item,
          ];

          onChange(nextItems);

        } catch {
          failedUploads.push(
            `${file.name}: Không thể tải ảnh lên.`
          );

        } finally {
          if (!keepPreview) {
            releasePreview(previewUrl);
          }

          if (mountedRef.current) {
            setActivePreview(null);
          }
        }
      }

    } finally {
      if (mountedRef.current) {
        setLocalErrors(failedUploads);
      }

      finishOperation();
    }
  }

  // ============================================
  // 5. XÓA ẢNH
  // ============================================

  async function handleRemove(item: UploadDto) {
    if (!startOperation()) {
      return;
    }

    try {
      // Ảnh pending chưa được sử dụng:
      // gọi API xóa ngay.
      if (item.status === "pending") {
        const result =
          await service.deletePendingImage(
            item.imageId
          );

        if (!mountedRef.current) {
          return;
        }

        if (!result.success) {
          setLocalErrors([
            result.message,
          ]);

          return;
        }
      }

      if (!mountedRef.current) {
        return;
      }

      // Ảnh attached chỉ được loại khỏi form.
      // Backend sẽ cleanup sau khi lưu thay đổi.
      onChange(
        value.filter(
          (image) =>
            image.imageId !== item.imageId
        )
      );

      const previewUrl =
        localPreviews[item.imageId];

      if (previewUrl) {
        releasePreview(previewUrl);
      }

      setLocalPreviews((current) => {
        const next = { ...current };

        delete next[item.imageId];

        return next;
      });

    } catch {
      if (mountedRef.current) {
        setLocalErrors([
          "Không thể xóa ảnh. Vui lòng thử lại.",
        ]);
      }

    } finally {
      finishOperation();
    }
  }

  // ============================================
  // 6. GIAO DIỆN
  // ============================================

  const addImageButton = remaining > 0 && !activePreview && (
    <button
      type="button"
      disabled={locked}
      onClick={() => inputRef.current?.click()}
      aria-label={isPostFormLayout ? "Thêm ảnh" : undefined}
      className={`flex flex-col items-center justify-center gap-2
        rounded-xl border border-dashed border-primary bg-primary-soft
        p-4 text-center text-primary transition-colors
        hover:border-primary-dark hover:text-primary-dark
        disabled:cursor-not-allowed disabled:opacity-50
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
        ${isPostFormLayout ? "min-h-40 w-full" : "aspect-square"}`}
    >
      {isPostFormLayout ? (
        <span className="flex size-12 items-center justify-center rounded-full bg-card">
          <ImagePlus size={26} aria-hidden="true" />
        </span>
      ) : (
        <ImagePlus size={30} aria-hidden="true" />
      )}

      <span className="text-sm font-bold">
        {isPostFormLayout ? "Bấm để chọn ảnh" : "Thêm ảnh"}
      </span>
    </button>
  );

  return (
    <div
      className={isPostFormLayout ? "@container min-w-0 space-y-4" : "space-y-4"}
      aria-busy={busy}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={limit > 1}
        disabled={locked || remaining === 0}
        className="hidden"
        onChange={(event) => {
          void handleFiles(event);
        }}
      />

      <div
        className="flex flex-wrap
          items-center justify-between gap-2"
      >
        <p className="text-sm font-semibold text-text">
          Đã chọn {imageCount}/{limit} ảnh
        </p>

        <p className="text-xs text-text-muted">
          JPG, JPEG, PNG, WebP · Tối đa 5 MB/ảnh
        </p>
      </div>

      {isPostFormLayout && addImageButton}

      <div
        className={
          isPostFormLayout
            ? displayItems.length === 0 && !activePreview
              ? "hidden"
              : "grid min-w-0 grid-cols-1 gap-3 @min-[180px]:grid-cols-2 @min-[300px]:grid-cols-3"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        }
      >
       {/* Danh sách ảnh cũ và ảnh mới */}

{displayItems.map((item, index) => {
  const preview =
    localPreviews[item.imageId] ??
    item.url;

  return (
    <div
      key={item.imageId}
      className="relative aspect-square
        overflow-hidden rounded-xl
        border border-border bg-card"
    >
      <ImagePreview
        key={preview ?? "empty"}
        src={preview}
        alt={`Ảnh đã chọn ${index + 1}`}
      />

      {purpose === "post" && index === 0 && (
        <span
          className={`absolute rounded-full font-semibold text-white
            ${isPostFormLayout
              ? "bottom-1 left-1 max-w-[calc(100%-0.5rem)] whitespace-nowrap bg-primary-dark px-1.5 py-0.5 text-[10px] leading-tight"
              : "bottom-2 left-2 bg-black/65 px-2 py-1 text-xs"
            }`}
        >
          Ảnh bìa
        </span>
      )}

      <button
        type="button"
        disabled={
          locked ||
          (
            item.isExisting &&
            !onRemoveExisting
          )
        }
        aria-label={`Xóa ảnh ${index + 1}`}
        title="Xóa ảnh"
        className={`absolute flex items-center justify-center rounded-full
          bg-black/60 text-white transition-colors hover:bg-danger
          disabled:cursor-not-allowed disabled:opacity-50
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
          ${isPostFormLayout ? "right-1 top-1 h-6 w-6" : "right-2 top-2 h-8 w-8"}`}
        onClick={() => {
          if (item.isExisting) {
            onRemoveExisting?.(item.imageId);

          } else if (item.upload) {
            void handleRemove(item.upload);
          }
        }}
      >
        <X size={isPostFormLayout ? 14 : 17} aria-hidden="true" />
      </button>
    </div>
  );
})}

        {/* Ảnh đang upload */}

        {activePreview && (
          <div
            className="relative aspect-square
              overflow-hidden rounded-xl
              border border-primary"
          >
            <ImagePreview
              key={activePreview.url}
              src={activePreview.url}
              alt={activePreview.name}
            />

            <div
              className="absolute inset-0 flex
                flex-col items-center justify-center
                gap-2 bg-black/45 p-2 text-white"
              role="status"
            >
              <span
                aria-hidden="true"
                className="h-7 w-7 animate-spin
                  rounded-full border-2
                  border-white border-t-transparent"
              />

              <span className="text-xs font-semibold">
                Đang tải ảnh...
              </span>
            </div>
          </div>
        )}

        {!isPostFormLayout && addImageButton}
      </div>

      {busy && (
        <p
          className="text-sm text-text-muted"
          role="status"
        >
          {activePreview
            ? "Đang tải ảnh, vui lòng chờ..."
            : "Đang xử lý ảnh..."}
        </p>
      )}

      {localErrors.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-xl
            border border-danger/30 bg-card p-3"
        >
          {localErrors.map((message, index) => (
            <p
              key={`${index}-${message}`}
              className="text-sm text-danger"
            >
              {message}
            </p>
          ))}

          <Button
            variant="ghost"
            disabled={locked}
            onClick={() => setLocalErrors([])}
            className="px-0"
          >
            Đóng thông báo
          </Button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default ImageUploader;