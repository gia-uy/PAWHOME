"use client";

/**
 * PawHome - Contact Button
 * Contract v1.4, TV1-10 (Uy).
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";

import {
  Button,
  LoginRequiredModal,
  useToast,
} from "@/components/ui";

import type {
  OpenConversation,
} from "@/types/postContact";

export interface ContactButtonProps {
  postId: string;
  authorId: string;
  viewerId: string | null;
  isAuthLoading?: boolean;

  openConversation: OpenConversation;

  // Chỉ dùng để kiểm thử điều hướng trong development.
  onNavigate?: (href: string) => void;

  className?: string;
}

const AUTH_ERROR_CODES = [
  "UNAUTHORIZED",
  "TOKEN_EXPIRED",
  "INVALID_TOKEN",
];

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export function ContactButton(
  props: ContactButtonProps,
) {
  // Reset trạng thái khi đổi bài đăng hoặc tài khoản.
  return (
    <ContactButtonContent
      key={JSON.stringify([
        props.postId,
        props.authorId,
        props.viewerId,
        props.isAuthLoading,
      ])}
      {...props}
    />
  );
}

function ContactButtonContent({
  postId,
  authorId,
  viewerId,
  isAuthLoading = false,
  openConversation,
  onNavigate,
  className = "",
}: ContactButtonProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const pending = useRef(false);
  const mounted = useRef(true);

  const isOwner =
    viewerId !== null &&
    viewerId.toLowerCase() === authorId.toLowerCase();

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  async function handleContact() {
    if (isAuthLoading || pending.current) {
      return;
    }

    // Guest phải đăng nhập.
    if (!viewerId) {
      setIsLoginOpen(true);
      return;
    }

    // Không tự liên hệ bài đăng của mình.
    if (isOwner) {
      toast({
        type: "error",
        message:
          "Bạn không thể liên hệ với bài đăng của chính mình.",
      });
      return;
    }

    pending.current = true;
    setIsSubmitting(true);

    try {
      const result = await openConversation(postId);

      // Bỏ qua kết quả nếu component đã unmount.
      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        if (AUTH_ERROR_CODES.includes(result.code)) {
          toast({
            type: "error",
            message: result.message,
          });

          setIsLoginOpen(true);
          return;
        }

        toast({
          type: "error",
          message:
            result.message ||
            "Không thể mở cuộc trò chuyện.",
        });

        return;
      }

      const conversationId = result.data?.conversationId;

      if (
        typeof conversationId !== "string" ||
        !OBJECT_ID.test(conversationId)
      ) {
        toast({
          type: "error",
          message: "Dữ liệu cuộc trò chuyện không hợp lệ.",
        });
        return;
      }

      const href =
        `/messages/${encodeURIComponent(conversationId)}`;

      // Development preview chưa cần Chat page thật.
      if (
        process.env.NODE_ENV === "development" &&
        onNavigate
      ) {
        onNavigate(href);
        return;
      }

      router.push(href);
    } catch {
      if (mounted.current) {
        toast({
          type: "error",
          message:
            "Không thể mở cuộc trò chuyện. Vui lòng thử lại.",
        });
      }
    } finally {
      pending.current = false;

      if (mounted.current) {
        setIsSubmitting(false);
      }
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="primary"
        className={`w-full ${className}`}
        disabled={isAuthLoading}
        isLoading={isSubmitting}
        onClick={handleContact}
      >
        <MessageCircle
          size={18}
          aria-hidden="true"
        />

        {isSubmitting
            ? "Đang kết nối..."
            : "Liên hệ người đăng"}
      </Button>

      <LoginRequiredModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        returnTo={`/posts/${encodeURIComponent(postId)}`}
      />
    </>
  );
}