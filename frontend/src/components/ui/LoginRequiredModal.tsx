"use client";

import { useRouter } from "next/navigation";
import Modal from "./Modal";
import Button from "./Button";

export interface LoginRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnTo?: string;
}

function getSafeReturnTo(value?: string): string | undefined {
  if (!value) return undefined;

  const candidate = value.trim();

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return "/";
  }

  try {
    const decoded = decodeURIComponent(candidate);

    if (
      decoded.startsWith("//") ||
      decoded.includes("\\")
    ) {
      return "/";
    }

    const parsed = new URL(
      candidate,
      "https://pawhome.local"
    );

    if (parsed.origin !== "https://pawhome.local") {
      return "/";
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export default function LoginRequiredModal({
  isOpen,
  onClose,
  returnTo,
}: LoginRequiredModalProps) {
  const router = useRouter();

  const navigateToAuth = (path: "/login" | "/register") => {
    const safeReturnTo = getSafeReturnTo(returnTo);

    const query = safeReturnTo
      ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
      : "";

    onClose();
    router.push(`${path}${query}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bạn cần đăng nhập"
    >
      <div className="flex flex-col gap-5">
        <p className="font-sans text-sm leading-6 text-text-muted">
          Đăng nhập hoặc đăng ký tài khoản PawHome để sử dụng
          chức năng này và kết nối với cộng đồng yêu thương
          thú cưng.
        </p>

        <div className="flex flex-col gap-3">
          <Button
            variant="primary"
            onClick={() => navigateToAuth("/login")}
            className="w-full"
          >
            Đăng nhập
          </Button>

          <Button
            variant="secondary"
            onClick={() => navigateToAuth("/register")}
            className="w-full"
          >
            Đăng ký tài khoản
          </Button>

          <Button
            variant="ghost"
            onClick={onClose}
            className="w-full"
          >
            Để sau
          </Button>
        </div>
      </div>
    </Modal>
  );
}
