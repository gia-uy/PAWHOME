import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { HomeStatistics } from "@/services/postServerService";

const categories = [
  {
    id: "see",
    title: "Tôi nhặt được bé đi lạc",
    description:
      "Thông báo bé được tìm thấy để chủ nuôi có thể liên hệ.",
    countKey: "foundActive" as const,
    countLabel: "bé đang chờ chủ",
    image: "/images/home/card_see.jpg",
    href: "/found",
    background: "bg-primary-soft",
    badge: "text-primary",
  },
  {
    id: "lost",
    title: "Tôi bị lạc thú cưng",
    description:
      "Đăng tin kèm ảnh, đặc điểm, khu vực để cộng đồng cùng tìm.",
    countKey: "lostActive" as const,
    countLabel: "bài đang tìm",
    image: "/images/home/card_lost.png",
    href: "/lost",
    background: "bg-cream",
    badge: "text-danger",
  },
  {
    id: "pick",
    title: "Tôi muốn nhận nuôi",
    description:
      "Kết nối những người yêu thương thú cưng và các bé cần mái nhà mới.",
    countKey: "adoptionActive" as const,
    countLabel: "bé chờ nhận nuôi",
    image: "/images/home/card_pick.jpg",
    href: "/adoption",
    background: "bg-success-soft",
    badge: "text-success",
  },
];

export default function CategorySection({
  stats,
}: {
  stats: HomeStatistics;
}) {
  return (
    <section className="
      mx-auto flex w-full max-w-[1440px]
      flex-col items-center gap-7
      px-4 py-12
      sm:px-6
      lg:px-20 lg:pb-10 lg:pt-8
    ">
      <h2 className="
        text-center font-heading text-2xl
        font-extrabold text-text
        sm:text-3xl
      ">
        Bạn cần PawHome giúp gì?
      </h2>

      <div className="
        grid w-full grid-cols-1 gap-5
        md:grid-cols-3 md:gap-3
        lg:gap-6
      ">
        {categories.map((category) => {
          const count = stats[category.countKey];

          return (
            <Link
              key={category.id}
              href={category.href}
              className={`
                group flex min-w-0 flex-col
                items-center gap-3 rounded-[24px]
                px-5 pb-7 pt-5
                transition-transform hover:-translate-y-1
                ${category.background}
              `}
            >
              {/* Image */}
              <div className="
                relative flex size-[112px]
                shrink-0 items-center justify-center
                overflow-hidden rounded-full
                border-4 border-white bg-white
                sm:size-[128px]
              ">
                <Image
                  src={category.image}
                  alt={category.title}
                  fill
                  sizes="128px"
                  className="object-contain p-1"
                />
              </div>

              {/* Title */}
              <h3 className="
                text-center font-heading text-lg
                font-bold leading-tight text-text
                sm:text-xl
              ">
                {category.title}
              </h3>

              {/* Description */}
              <p className="
                max-w-[300px] min-h-[42px]
                text-center font-sans text-xs
                leading-[1.5] text-text-muted
              ">
                {category.description}
              </p>

              {/* Count */}
              <span className="
                rounded-full bg-white px-3 py-1
                font-sans text-xs font-bold
              ">
                <span className={category.badge}>
                  • {count === null
                    ? "Chưa có dữ liệu"
                    : `${count.toLocaleString("vi-VN")} ${category.countLabel}`}
                </span>
              </span>

              {/* CTA */}
              <span className="
                inline-flex items-center gap-2
                rounded-full border border-border
                bg-white/50 px-4 py-2
                font-sans text-xs font-semibold text-text
                transition-colors group-hover:bg-white
              ">
                Xem danh sách
                <ChevronRight size={14} />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}