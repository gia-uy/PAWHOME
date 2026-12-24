import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import type { HomeStatistics } from "@/services/postServerService";

import QuickSearch from "./QuickSearch";

export default function HeroSection({
  stats,
}: {
  stats: HomeStatistics;
}) {
  const statistics = [
    {
      value: stats.totalPosts?.toLocaleString("vi-VN") ?? "—",
      label: "bài đăng",
      color: "text-primary",
    },
    {
      value: stats.reunited?.toLocaleString("vi-VN") ?? "—",
      label: "bé đã về nhà",
      color: "text-primary",
    },
    {
      value: stats.adopted?.toLocaleString("vi-VN") ?? "—",
      label: "bé được nhận nuôi",
      color: "text-success",
    },
  ];
  return (
    <section className="relative isolate">
      {/* Background */}
      <div className="
        absolute inset-x-0 top-0
        h-[540px] overflow-hidden
        lg:h-[580px]
      ">
        <Image
          src="/images/banners/banner-home.svg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      <div className="
        relative mx-auto max-w-[1440px]
        px-4 pb-10 pt-10
        sm:px-6
        lg:min-h-[680px] lg:px-20
        lg:pb-0 lg:pt-16
      ">
        {/* Hero Content */}
        <div className="max-w-[660px]">
          <p className="
            mb-4 font-sans text-[11px] font-bold
            tracking-[1px] text-primary-dark
            sm:text-[13px]
          ">
            CỘNG ĐỒNG YÊU THÚ CƯNG · MIỄN PHÍ
          </p>

          <h1 className="
            max-w-[660px]
            font-heading text-[36px] font-extrabold
            leading-[1.08] text-text
            sm:text-[44px]
            lg:text-[56px]
          ">
            Đưa bé lạc về nhà,
            <br />
            trao bé một mái ấm mới
          </h1>

          <p className="
            mt-5 max-w-[540px]
            font-sans text-sm leading-[1.6] text-text
            sm:text-base
          ">
            Đăng tin thú cưng thất lạc, tìm chủ cho bé đi lạc
            và kết nối nhận nuôi – tất cả ở một nơi.
            Liên hệ trực tiếp với người đăng qua khung chat.
          </p>

          <Link
            href="/posts/create"
            className="
              mt-6 inline-flex items-center gap-2
              rounded-full bg-primary-dark
              py-2 pl-6 pr-1.5
              font-sans text-sm font-semibold text-white
              transition-colors hover:bg-primary
            "
          >
            Đăng bài ngay

            <span className="
              flex size-[26px] items-center justify-center
              rounded-full bg-white text-primary-dark
            ">
              <ChevronRight size={17} />
            </span>
          </Link>
        </div>

        {/* Statistics */}
        <div className="
          mt-8 inline-flex items-center gap-5
          rounded-[18px] bg-white px-5 py-3
          shadow-[0_6px_16px_rgba(28,43,71,0.08)]
          sm:gap-7
          lg:absolute lg:left-20 lg:top-[427px] lg:mt-0
        ">
          {statistics.map((item) => (
            <div key={item.label} className="flex flex-col">
              <span className={`
                font-heading text-xl font-extrabold
                sm:text-2xl ${item.color}
              `}>
                {item.value}
              </span>

              <span className="whitespace-nowrap font-sans text-[10px] text-text-muted sm:text-xs">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Quick Search */}
        <div className="
          mt-8
          lg:absolute lg:inset-x-20 lg:top-[548px] lg:mt-0
        ">
          <QuickSearch />
        </div>
      </div>
    </section>
  );
}
