"use client";

import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import LoginRequiredModal from "@/components/ui/LoginRequiredModal";

const explorationLinks = [
  { label: "Thú cưng thất lạc", href: "/lost" },
  { label: "Thú cưng tìm chủ", href: "/found" },
  { label: "Nhận nuôi", href: "/adoption" },
  { label: "Đăng bài mới", href: "/posts/create" },
];

const supportLinks = [
  { label: "Giới thiệu PawHome", href: "/about" },
  { label: "Hướng dẫn sử dụng", href: "/about#guide" },
  {
    label: "Báo cáo vi phạm",
    href: "mailto:pawhome.support@gmail.com?subject=B%C3%A1o%20c%C3%A1o%20vi%20ph%E1%BA%A1m%20PawHome",
  },
];

function FooterLink({
  label,
  href,
}: {
  label: string;
  href: string;
}) {
  const className =
    "font-sans text-sm text-white/90 transition-colors hover:text-accent hover:underline underline-offset-4";

  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={className}>
        {label}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}

export default function Footer({
  isAuthenticated = false,
  isLoading = false,
}: {
  isAuthenticated?: boolean;
  isLoading?: boolean;
}) {
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  return (
    <footer className="w-full bg-background px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] overflow-hidden rounded-[24px] bg-primary-dark px-6 pb-7 pt-8 text-card sm:px-10 sm:pt-10 xl:px-14 xl:pt-12">

        {/* Footer Columns */}
        <div className="grid grid-cols-1 gap-9 pb-10 sm:grid-cols-2 sm:gap-x-10 xl:grid-cols-[380px_110px_129px_193px] xl:justify-between xl:gap-x-10 xl:pb-10">

          {/* Brand */}
          <div className="flex flex-col items-start gap-4 sm:col-span-2 xl:col-span-1 xl:pt-14">

            <Link
              href="/"
              aria-label="PawHome - Trang chủ"
              className="flex items-center gap-2"
            >
              <Image
                src="/images/logo/mark.svg"
                alt=""
                width={40}
                height={40}
                className="size-10 shrink-0"
              />

              <span className="whitespace-nowrap font-logo text-[38px] leading-none sm:text-[46px] xl:text-[56px]">
                <span className="text-white">Paw</span>
                <span className="text-accent">Home</span>
              </span>
            </Link>

            <p className="max-w-[360px] font-sans text-sm leading-[1.6] text-white">
              Nơi kết nối những người yêu thú cưng: tìm lại bé đi lạc, giúp bé tìm về với chủ và trao cho bé một mái nhà mới.
            </p>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-text px-2.5 py-1">
              <ShieldCheck
                size={14}
                className="shrink-0 text-accent"
                aria-hidden="true"
              />

              <span className="whitespace-nowrap font-sans text-xs font-semibold text-white">
                Không mua bán · Không thu phí nhận nuôi
              </span>
            </div>
          </div>

          {/* Exploration */}
          <div className="flex flex-col items-start gap-[14px] xl:pt-14">
            <h2 className="mb-1 font-heading text-xl font-bold text-white">
              Khám phá
            </h2>

            {explorationLinks.map((item) => item.href === "/posts/create" && !isAuthenticated ? (
              <button
                key={item.href}
                type="button"
                disabled={isLoading}
                onClick={() => setLoginModalOpen(true)}
                className="font-sans text-sm text-white/90 transition-colors hover:text-accent hover:underline underline-offset-4 text-left disabled:opacity-50"
              >
                {item.label}
              </button>
            ) : (
              <FooterLink
                key={item.label}
                label={item.label}
                href={item.href}
              />
            ))}
          </div>

          {/* Support */}
          <div className="flex flex-col items-start gap-[14px] xl:pt-14">
            <h2 className="mb-1 font-heading text-xl font-bold text-white">
              Hỗ trợ
            </h2>

            {supportLinks.map((item) => (
              <FooterLink
                key={item.label}
                label={item.label}
                href={item.href}
              />
            ))}
          </div>

          {/* Contact */}
          <div className="flex flex-col items-start gap-[14px] xl:pt-14">
            <h2 className="mb-1 font-heading text-xl font-bold text-white">
              Liên hệ
            </h2>

            <a
              href="mailto:pawhome.support@gmail.com"
              className="break-all font-sans text-sm text-white/90 transition-colors hover:text-accent"
            >
              pawhome.support@gmail.com
            </a>

            <p className="font-sans text-sm text-white/90">
              TP. Hồ Chí Minh
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="flex flex-col gap-2 border-t border-white/80 pb-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-sans text-[13px] text-white">
            © 2026 PawHome
          </p>
        </div>
      </div>
      <LoginRequiredModal
        isOpen={loginModalOpen && !isLoading && !isAuthenticated}
        onClose={() => setLoginModalOpen(false)}
        returnTo="/posts/create"
      />
    </footer>
  );
}
