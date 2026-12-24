import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function CreatePostBanner() {
  return (
    <section className="w-full px-4 py-10 sm:px-6 lg:px-20">
      <div className="
        flex flex-col items-stretch gap-5
        overflow-hidden rounded-[28px]
        bg-text
        md:flex-row md:items-center md:gap-7
        md:rounded-full md:pr-7
      ">
        {/* Free Badge */}
        <div className="
          flex h-[100px] shrink-0 items-center
          justify-center bg-accent
          px-6 md:h-[120px] md:w-[200px]
        ">
          <span className="
            font-heading text-[30px]
            font-extrabold text-text
          ">
            MIỄN PHÍ
          </span>
        </div>

        {/* Content */}
        <div className="
          flex flex-1 flex-col gap-1
          px-5 md:min-w-0 md:px-0
        ">
          <h2 className="
            font-heading text-xl font-bold
            text-white sm:text-2xl
          ">
            Vừa nhặt được một bé đi lạc?
          </h2>

          <p className="
            font-sans text-sm leading-6
            text-border
          ">
            Đăng bài “Tìm chủ” – hệ thống tự gợi ý
            các bài thất lạc tương đồng.
          </p>
        </div>

        {/* CTA */}
        <div className="px-5 pb-6 md:px-0 md:pb-0">
          <Link
            href="/posts/create?type=found"
            className="
              inline-flex w-full items-center
              justify-center gap-2 rounded-full
              bg-primary-dark py-3.5 pl-6 pr-1.5
              font-sans text-sm font-semibold
              text-white transition-colors
              hover:bg-primary
              md:w-auto md:whitespace-nowrap
            "
          >
            Đăng bài tìm chủ

            <span className="
              flex size-[26px] shrink-0
              items-center justify-center
              rounded-full bg-white text-primary-dark
            ">
              <ChevronRight size={17} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
