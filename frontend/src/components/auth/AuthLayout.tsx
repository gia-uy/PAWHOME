"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Heart, PawPrint, ShieldCheck } from "lucide-react";

const panels: Record<string, { background: string; title: string; description: string }> = {
  "/login": {
    background: "login",
    title: "Chào mừng bạn\nquay lại PawHome!",
    description: "Đăng nhập để đăng bài, lưu tin và trò chuyện trực tiếp với cộng đồng yêu thú cưng.",
  },
  "/register": {
    background: "register", title: "Cùng nhau đưa\nmỗi bé về nhà.",
    description: "Tạo tài khoản để đăng tin thất lạc, tìm chủ hoặc tìm người nhận nuôi – hoàn toàn miễn phí.",
  },
  "/forgot-password": {
    background: "forgot-password", title: "Đừng lo,\nchúng mình giúp bạn!",
    description: "Nhập email đã đăng ký, PawHome sẽ gửi đường dẫn đặt lại mật khẩu có thời hạn.",
  },
  "/reset-password": {
    background: "reset-password", title: "Tạo mật khẩu\nmới an toàn hơn",
    description: "Đường dẫn chỉ dùng được một lần và sẽ hết hạn sau 15 phút.",
  },
  "/verify-email": {
    background: "verify-email", title: "Một bước nữa\nlà sẵn sàng.",
    description: "Xác minh email giúp bảo vệ tài khoản và cộng đồng PawHome. Chỉ tài khoản đã xác minh mới đăng nhập được.",
  },
};

function Logo() {
  return (
    <Link href="/" aria-label="PawHome — về trang chủ"
      className="inline-flex rounded-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-4">
      <Image src="/images/logo/logo.svg" alt="PawHome" width={192} height={48} priority unoptimized className="h-10 w-auto sm:h-12" />
    </Link>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const panel = panels[pathname] ?? panels["/login"];
  const isLogin = pathname === "/login";
  const isSimple = isLogin || pathname === "/register" || pathname === "/verify-email" || pathname === "/forgot-password" || pathname === "/reset-password";

  return (
    <div className="min-h-svh bg-background">
      <a href="#auth-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-input focus:bg-card focus:p-3 focus:text-primary-dark">
        Chuyển đến biểu mẫu
      </a>
      <div className="mx-auto min-h-svh max-w-[1280px] lg:grid lg:grid-cols-[0.95fr_1.05fr]">
        <aside className={`relative hidden overflow-hidden bg-primary-soft lg:flex lg:flex-col lg:p-12 xl:p-14 ${isSimple ? "lg:justify-start" : "lg:justify-between"}`}>
          <Image src={`/images/auth/auth-bg-${panel.background}.svg`} alt="" fill priority unoptimized sizes="50vw" className="object-cover" />
          <div className="relative"><Logo /></div>

          <div className={`relative ${isSimple ? "mt-20" : "my-16"}`}>
            {!isSimple && (
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-2 text-xs font-bold tracking-wide text-primary-dark">
              <PawPrint size={15} aria-hidden="true" /> CỘNG ĐỒNG YÊU THÚ CƯNG
            </span>
            )}
            <p className="whitespace-pre-line font-heading text-[44px] font-extrabold leading-[1.18] tracking-tight text-text xl:text-5xl">
              {panel.title}
            </p>
            <p className="mt-5 max-w-sm text-base leading-7 text-text">{panel.description}</p>

            {!isSimple && <div className="mt-10 inline-flex items-center gap-3 rounded-card border border-white/80 bg-card/80 px-4 py-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-text">
                <Heart size={19} aria-hidden="true" />
              </span>
              <div className="text-sm leading-5">
                <p className="font-bold">Kết nối bằng sự quan tâm</p>
                <p className="mt-0.5 text-text-muted">Tìm bé lạc · Tìm chủ · Nhận nuôi</p>
              </div>
            </div>}
          </div>

          {!isSimple && <p className="relative flex items-center gap-2 text-sm text-text">
            <ShieldCheck size={17} aria-hidden="true" /> Miễn phí kết nối. Không mua bán thú cưng.
          </p>}
        </aside>

        <div className="flex min-w-0 flex-col bg-card px-6 py-6 sm:px-12 sm:py-8 lg:px-12 xl:px-16">
          <header className="mb-8 flex items-center justify-between gap-4 lg:mb-0 lg:justify-end">
            <div className="lg:hidden"><Logo /></div>
            <Link href="/" className={`inline-flex shrink-0 items-center gap-1.5 rounded-input py-2 text-sm font-semibold text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark ${isSimple ? "lg:sr-only" : ""}`}>
              <ArrowLeft size={16} aria-hidden="true" /><span>Trang chủ</span>
            </Link>
          </header>
          <main id="auth-main" tabIndex={-1} className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-6 outline-none sm:py-10 lg:py-12">
            {children}
          </main>
          {!isSimple && <p className="mt-6 text-center text-xs leading-5 text-text-muted">PawHome · Kết nối yêu thương, tìm lại mái nhà</p>}
        </div>
      </div>
    </div>
  );
}
