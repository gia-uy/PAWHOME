"use client";

import {
  useState,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";

import PetForm, {
  type PetFormImagesProps,
  type PetImageService,
} from "@/components/posts/PetForm";

import {
  toCreatePostPayload,
  type PetFormValues,
} from "@/lib/post-form.schema";

import type {
  OwnerPostService,
} from "@/services/postOwnerService";

import {
  useToast,
} from "@/components/ui/ToastProvider";

interface CreatePostViewProps {
  service: OwnerPostService;
  uploadService?: PetImageService;

  onCancel: () => void;

  renderImages?: (
    props: PetFormImagesProps
  ) => ReactNode;
}

export default function CreatePostView({
  service,
  uploadService,
  onCancel,
  renderImages,
}: CreatePostViewProps) {
  const router = useRouter();

  const { toast } = useToast();

  const [submitError, setSubmitError] =
    useState("");

  async function handleCreate(
    values: PetFormValues
  ) {
    setSubmitError("");

    try {
      // Chuyển dữ liệu form sang payload API
      const payload = toCreatePostPayload(values);

      // Gửi yêu cầu tạo bài đăng
      const result = await service.createPost(payload);

      if (!result.success) {
        setSubmitError(result.message);

        toast({
          type: "error",
          message: result.message,
        });

        return result;
      }

      // Hiển thị thông báo thành công
      toast({
        type: "success",
        message: "Đăng bài thành công!",
      });

      // Chuyển đến bài đăng vừa tạo
      router.push(
        `/posts/${encodeURIComponent(result.data._id)}`
      );
    } catch {
      const message =
        "Không thể đăng bài. Vui lòng thử lại.";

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
          Đăng bài mới
        </h1>

        <p className="text-text-muted">
          Chia sẻ thông tin thú cưng để cộng đồng
          có thể hỗ trợ bạn.
        </p>
      </div>

      <PetForm
        mode="create"
        uploadService={uploadService}
        onSubmit={handleCreate}
        onCancel={onCancel}
        submitError={submitError}
        renderImages={renderImages}
/>
    </main>
  );
}