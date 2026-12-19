"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";

import PetForm, {
  type PetFormImagesProps,
  type PetImageService,
} from "@/components/posts/PetForm";

import {
  toPetFormValues,
  toUpdatePostPayload,
  type PetFormValues,
} from "@/lib/post-form.schema";

import type {
  OwnerPostService,
} from "@/services/postOwnerService";

import type {
  ApiResponse,
  OwnerPostDto,
  PostImage,
} from "@/types/post";

import { Button } from "@/components/ui";

import {
  useToast,
} from "@/components/ui/ToastProvider";

interface EditPostViewProps {
  postId: string;

  service: OwnerPostService;
  uploadService?: PetImageService;

  renderImages?: (
    props: PetFormImagesProps & {
      existingImages: PostImage[];
    }
  ) => ReactNode;
}

interface LoadResult {
  postId: string;
  service: OwnerPostService;
  attempt: number;

  response: ApiResponse<OwnerPostDto> | null;

  message?: string;
}

export default function EditPostView({
  postId,
  service,
  uploadService,
  renderImages,
}: EditPostViewProps) {
  const router = useRouter();

  const { toast } = useToast();

  const [attempt, setAttempt] = useState(0);

  const [loaded, setLoaded] =
    useState<LoadResult | null>(null);

  const [submitError, setSubmitError] =
    useState("");

  // Lấy dữ liệu bài đăng của chủ sở hữu

  useEffect(() => {
    const controller = new AbortController();

    async function loadPost() {
      try {
        const response = await service.getMineById(
          postId,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setLoaded({
            postId,
            service,
            attempt,
            response,
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({
            postId,
            service,
            attempt,
            response: null,
            message: "Không thể tải bài đăng.",
          });
        }
      }
    }

    void loadPost();

    return () => {
      controller.abort();
    };
  }, [postId, service, attempt]);

  const current =
    loaded?.postId === postId &&
    loaded.service === service &&
    loaded.attempt === attempt
      ? loaded
      : null;

  // Trạng thái đang tải

  if (!current) {
    return (
      <div
        role="status"
        className="py-20 text-center text-text-muted"
      >
        Đang tải bài đăng...
      </div>
    );
  }

  // Trạng thái lỗi hoặc không tìm thấy

  if (!current.response?.success) {
    return (
      <section
        className="mx-auto max-w-lg space-y-5
          px-4 py-16 text-center"
      >
        <h1 className="text-2xl font-bold text-text">
          Không thể mở bài đăng
        </h1>

        <p role="alert" className="text-text-muted">
          {
            current.response?.message ??
            current.message ??
            "Vui lòng thử lại."
          }
        </p>

        <div className="flex justify-center gap-3">
          <Button
            variant="outline"
            onClick={() => router.push("/my-posts")}
          >
            Bài đăng của tôi
          </Button>

          <Button
            onClick={() => setAttempt(
              (value) => value + 1
            )}
          >
            Thử lại
          </Button>
        </div>
      </section>
    );
  }

  const post = current.response.data;

  const initialValues = toPetFormValues(post);

  // Xử lý lưu thay đổi

  async function handleUpdate(
    values: PetFormValues
  ) {
    setSubmitError("");

    const payload = toUpdatePostPayload(
      values,
      initialValues
    );

    if (Object.keys(payload).length === 0) {
      toast({
        type: "info",
        message: "Không có thay đổi cần lưu.",
      });

      return;
    }

    try {
      const result = await service.updatePost(
        postId,
        payload
      );

      if (!result.success) {
        setSubmitError(result.message);

        toast({
          type: "error",
          message: result.message,
        });

        return result;
      }

      toast({
        type: "success",
        message: "Cập nhật bài đăng thành công!",
      });

      // Bài đang bị ẩn không có trang chi tiết công khai

      if (result.data.isHidden) {
        router.push("/my-posts");
      } else {
        router.push(
          `/posts/${encodeURIComponent(result.data._id)}`
        );
      }
    } catch {
      const message =
        "Không thể cập nhật bài đăng. Vui lòng thử lại.";

      setSubmitError(message);

      toast({
        type: "error",
        message,
      });
    }
  }

  return (
    <main
      className="mx-auto w-full max-w-[1440px]
        px-4 py-8 sm:px-6 lg:px-20 lg:py-12"
    >
      <div className="mb-8 space-y-2">
        <h1
          className="text-3xl font-bold
            text-text sm:text-4xl"
        >
          Chỉnh sửa bài đăng
        </h1>

        <p className="text-text-muted">
          Cập nhật thông tin thú cưng của bạn.
        </p>
      </div>

      {post.isHidden && (
        <div
          role="status"
          className="mb-6 rounded-xl border
            border-border bg-card p-4 text-sm text-text"
        >
          Bài đăng đang bị ẩn. Việc chỉnh sửa
          không thay đổi trạng thái hiển thị của bài.
        </div>
      )}

      <PetForm
  key={`${postId}-${attempt}`}
  mode="edit"
  initialValues={initialValues}
  existingImages={post.images}
  uploadService={uploadService}
  onSubmit={handleUpdate}
  onCancel={() => router.push("/my-posts")}
  submitError={submitError}
  renderImages={
    renderImages
      ? (props) => renderImages({
          ...props,
          existingImages: post.images,
        })
      : undefined
  }
/>
    </main>
  );
}