"use client";

/**
 * PawHome - Temporary ReportButton
 * Contract v1.4, TV1-10 (Uy).
 * Dev/test only. Replace with TV2's ReportButton.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Flag } from "lucide-react";

import {
  Button,
  LoginRequiredModal,
  useToast,
} from "@/components/ui";

import { mockPosts } from "@/mocks/posts.mock";

import type { ApiResponse } from "@/types/post";

import type {
  MockContactActor,
} from "@/services/contactMockService";

interface MockReportResult {
  postId: string;
  status: "pending";
}

interface MockReportContextValue {
  actor: MockContactActor | null;
  isAuthLoading: boolean;

  submitReport: (
    postId: string,
  ) => Promise<ApiResponse<MockReportResult>>;
}

const MockReportContext =
  createContext<MockReportContextValue | null>(null);

interface MockReportProviderProps {
  children: ReactNode;
  actor: MockContactActor | null;
  isAuthLoading?: boolean;
  shouldFail?: boolean;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export function MockReportProvider({
  children,
  actor,
  isAuthLoading = false,
  shouldFail = false,
}: MockReportProviderProps) {
  // Lưu các cặp tài khoản + bài đăng đã report.
  const pendingReports = useRef(new Set<string>());

  async function submitReport(
    postId: string,
  ): Promise<ApiResponse<MockReportResult>> {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 250);
    });

    if (!actor) {
      return {
        success: false,
        data: null,
        code: "UNAUTHORIZED",
        message: "Vui lòng đăng nhập.",
      };
    }

    if (actor.isLocked) {
      return {
        success: false,
        data: null,
        code: "ACCOUNT_LOCKED",
        message: "Tài khoản của bạn đã bị khóa.",
      };
    }

    if (
      typeof postId !== "string" ||
      !OBJECT_ID.test(postId)
    ) {
      return {
        success: false,
        data: null,
        code: "VALIDATION_ERROR",
        message: "ID bài đăng không hợp lệ.",
      };
    }

    const id = postId.toLowerCase();

    const post = mockPosts.find(
      (item) => item._id === id,
    );

    if (!post) {
      return {
        success: false,
        data: null,
        code: "NOT_FOUND",
        message: "Bài đăng không còn công khai.",
      };
    }

    const reporterId = actor._id.toLowerCase();

    if (post.authorId === reporterId) {
      return {
        success: false,
        data: null,
        code: "FORBIDDEN",
        message:
          "Bạn không thể báo cáo bài đăng của chính mình.",
      };
    }

    if (shouldFail) {
      return {
        success: false,
        data: null,
        code: "INTERNAL_ERROR",
        message:
          "Không thể gửi báo cáo. Vui lòng thử lại.",
      };
    }

    const key = `${reporterId}:${id}`;

    if (pendingReports.current.has(key)) {
      return {
        success: false,
        data: null,
        code: "DUPLICATE_REPORT",
        message:
          "Bạn đã gửi báo cáo cho bài đăng này và đang chờ xử lý.",
      };
    }

    pendingReports.current.add(key);

    return {
      success: true,
      data: {
        postId: id,
        status: "pending",
      },
      message: "Gửi báo cáo thành công.",
    };
  }

  if (process.env.NODE_ENV === "production") {
    return <>{children}</>;
  }

  return (
    <MockReportContext.Provider
      value={{
        actor,
        isAuthLoading,
        submitReport,
      }}
    >
      {children}
    </MockReportContext.Provider>
  );
}

// Giữ đúng prop postId theo hợp đồng.
export interface MockReportButtonProps {
  postId: string;
}

export function MockReportButton({
  postId,
}: MockReportButtonProps) {
  const context = useContext(MockReportContext);

  if (
    !context ||
    process.env.NODE_ENV === "production"
  ) {
    return null;
  }

  return (
    <MockReportButtonContent
      key={JSON.stringify([
        postId,
        context.actor?._id,
        context.isAuthLoading,
      ])}
      postId={postId}
      context={context}
    />
  );
}

function MockReportButtonContent({
  postId,
  context,
}: {
  postId: string;
  context: MockReportContextValue;
}) {
  const { toast } = useToast();

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pending = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  async function handleReport() {
    if (context.isAuthLoading || pending.current) {
      return;
    }

    if (!context.actor) {
      setIsLoginOpen(true);
      return;
    }

    pending.current = true;
    setIsSubmitting(true);

    try {
      const result = await context.submitReport(postId);

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        toast({
          type: "error",
          message: result.message,
        });

        if (result.code === "UNAUTHORIZED") {
          setIsLoginOpen(true);
        }

        return;
      }

      toast({
        type: "success",
        message: result.message,
      });
    } catch {
      if (mounted.current) {
        toast({
          type: "error",
          message:
            "Không thể gửi báo cáo. Vui lòng thử lại.",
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
        variant="secondary"
        className="w-full bg-secondary-soft! text-danger!"
        disabled={context.isAuthLoading}
        isLoading={isSubmitting}
        onClick={handleReport}
      >
        <Flag size={18} aria-hidden="true" />

        {isSubmitting
          ? "Đang gửi..."
          : "Báo cáo"}
      </Button>

      <LoginRequiredModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        returnTo={`/posts/${encodeURIComponent(postId)}`}
      />
    </>
  );
}