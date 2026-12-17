import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  FileText,
  HeartHandshake,
  House,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import CreatePostLink from "@/components/layout/CreatePostLink";

export const metadata: Metadata = {
  title: "Giới thiệu & hướng dẫn | PawHome",
  description: "Tìm hiểu PawHome và cách đăng bài, tìm kiếm, liên hệ, nhận nuôi và bàn giao thú cưng an toàn.",
};

const categories = [
  {
    title: "Thú cưng thất lạc",
    description: "Đăng thông tin và hình ảnh của bé, địa điểm và ngày thất lạc để cộng đồng giúp bạn tìm lại bé.",
    href: "/lost",
    action: "Xem bài thất lạc",
    icon: Search,
    tone: "bg-secondary-soft text-danger",
  },
  {
    title: "Thú cưng tìm chủ",
    description: "Khi gặp một bé đi lạc, chia sẻ dấu hiệu nhận dạng và khu vực tìm thấy để kết nối với chủ của bé.",
    href: "/found",
    action: "Xem bài tìm chủ",
    icon: MapPin,
    tone: "bg-primary-soft text-primary-dark",
  },
  {
    title: "Nhận nuôi",
    description: "Chia sẻ tình trạng sức khỏe và điều kiện nhận nuôi của bé để tìm một gia đình chăm sóc phù hợp.",
    href: "/adoption",
    action: "Xem bài nhận nuôi",
    icon: HeartHandshake,
    tone: "bg-success-soft text-success",
  },
] as const;

const steps = [
  {
    title: "Đăng bài",
    description: "Đăng nhập, chọn Đăng bài và loại bài phù hợp. Điền thông tin, chọn tỉnh/ thành và xã/ phường, thêm từ 1 đến 5 ảnh rõ nét rồi gửi bài.",
    icon: FileText,
  },
  {
    title: "Tìm kiếm và lọc",
    description: "Mở trang chủ hoặc một danh mục. Dùng từ khóa, loài, tỉnh/ thành, xã/ phường, trạng thái và thứ tự sắp xếp để tìm bài phù hợp.",
    icon: Search,
  },
  {
    title: "Liên hệ",
    description: "Mở chi tiết bài đăng để xem thông tin của bé. Đăng nhập và sử dụng chức năng nhắn tin để trao đổi trực tiếp với người đăng, xác minh thông tin trước khi gặp.",
    icon: MessageCircle,
  },
  {
    title: "Cập nhật trạng thái",
    description: "Nếu là chủ bài, vào Bài của tôi để đánh dấu Đã hoàn thành khi bé đã về với chủ hoặc được nhận nuôi. Có thể mở lại bài nếu vẫn cần hỗ trợ.",
    icon: CheckCircle2,
  },
] as const;

const safety = [
  "Xác minh người nhận hoặc chủ sở hữu bằng hình ảnh, đặc điểm nhận dạng và các thông tin liên quan trước khi bàn giao.",
  "Hẹn gặp ở nơi công cộng, an toàn. Có thể nhờ người tin cậy đi cùng khi cần.",
  "Không công khai địa chỉ nhà, giấy tờ cá nhân hay thông tin nhạy cảm.",
  "PawHome không phục vụ mua bán thú cưng. Không yêu cầu chuyển tiền, đặt cọc hoặc thu phí nhận nuôi.",
];

const primaryLink = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-dark px-6 py-3 font-sans text-sm font-bold text-white transition-colors hover:bg-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

export default function AboutPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-4 py-8 sm:px-6 sm:py-12 lg:gap-16 lg:px-20">
      <section className="grid items-center gap-8 overflow-hidden rounded-[28px] bg-primary-soft px-6 py-10 sm:px-10 lg:grid-cols-[1.35fr_1fr] lg:px-14 lg:py-14">
        <div className="flex flex-col items-start gap-5">
          <h1 className="font-heading text-4xl font-extrabold leading-tight text-text sm:text-5xl">
            Giới thiệu về
            <span className="mt-1 block font-logo text-primary-dark">PawHome</span>
          </h1>
          <p className="max-w-2xl font-sans text-base leading-7 text-text sm:text-lg sm:leading-8">
            PawHome là cộng đồng kết nối những người yêu thú cưng, cùng tìm lại các bé bị thất lạc, giúp bé tìm về với chủ và trao cơ hội có một mái nhà mới cho các bé cần được nhận nuôi.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/" className={primaryLink}>
              <House size={18} aria-hidden="true" /> Về trang chủ
            </Link>
            <CreatePostLink className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary-dark bg-card px-6 py-3 font-sans text-sm font-bold text-primary-dark transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
        </div>
        <div className="flex w-full items-center justify-center">
          <Image
            src="/images/logo/mark.svg"
            alt="Logo PawHome"
            width={300}
            height={300}
            className="h-auto w-[180px] object-contain sm:w-[240px] lg:w-[300px]"
          />
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="flex flex-col gap-6">
        <h2 id="categories-heading" className="font-heading text-3xl font-extrabold text-text sm:text-4xl">Ba loại bài đăng</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {categories.map(({ title, description, href, action, icon: Icon, tone }) => (
            <article key={href} className="flex h-full flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className={`flex size-12 items-center justify-center rounded-2xl ${tone}`}>
                <Icon size={25} aria-hidden="true" />
              </div>
              <h3 className="font-heading text-xl font-bold text-text">{title}</h3>
              <p className="flex-1 font-sans text-sm leading-6 text-text-muted">{description}</p>
              <Link href={href} className="inline-flex items-center gap-2 rounded-md py-1 font-sans text-sm font-bold text-primary-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {action} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="guide" aria-labelledby="guide-heading" className="scroll-mt-28">
        <h2 id="guide-heading" className="font-heading text-3xl font-extrabold text-text sm:text-4xl">Hướng dẫn sử dụng</h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-2">
          {steps.map(({ title, description, icon: Icon }, index) => (
            <li key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-dark">
                <Icon size={23} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-heading text-xl font-bold text-text">{index + 1}. {title}</h3>
                <p className="mt-2 font-sans text-sm leading-6 text-text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="safety-heading" className="rounded-[24px] border border-border bg-success-soft px-6 py-8 sm:px-10">
        <div className="flex items-center gap-3">
          <ShieldCheck className="shrink-0 text-success" size={32} aria-hidden="true" />
          <h2 id="safety-heading" className="font-heading text-2xl font-extrabold text-text sm:text-3xl">Bàn giao thú cưng an toàn</h2>
        </div>
        <ul className="mt-5 list-disc space-y-3 pl-6 font-sans text-sm leading-6 text-text sm:text-base">
          {safety.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
    </div>
  );
}
