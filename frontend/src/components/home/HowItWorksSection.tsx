import {
  Upload,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Đăng bài",
    description:
      "Chọn loại bài: Thất lạc, Tìm chủ hoặc Nhận nuôi. Tải ảnh và mô tả đặc điểm bé.",
    icon: Upload,
    background: "bg-cream",
    iconBackground: "bg-primary",
    numberColor: "text-primary",
    titleColor: "text-text",
    descriptionColor: "text-text",
  },
  {
    number: "02",
    title: "Kết nối qua chat",
    description:
      "Người quan tâm bấm “Liên hệ” để nhắn tin, gửi ảnh đối chiếu trực tiếp với bạn.",
    icon: MessageCircle,
    background: "bg-secondary-soft",
    iconBackground: "bg-primary",
    numberColor: "text-primary",
    titleColor: "text-text",
    descriptionColor: "text-text",
  },
  {
    number: "03",
    title: "Cập nhật trạng thái",
    description:
      "Khi bé đã về nhà hoặc được nhận nuôi, cập nhật trạng thái để báo cho cộng đồng.",
    icon: CheckCircle2,
    background: "bg-success",
    iconBackground: "bg-accent",
    numberColor: "text-accent",
    titleColor: "text-white",
    descriptionColor: "text-white",
  },
];

export default function HowItWorksSection() {
  return (
    <section className="
      mx-auto flex w-full max-w-[1440px]
      flex-col items-center gap-7
      px-4 pb-12 pt-8
      sm:px-6
      lg:px-20 lg:pb-[72px]
    ">
      {/* Heading */}
      <h2 className="
        text-center font-heading
        text-2xl font-extrabold text-text
        sm:text-3xl
      ">
        Cách PawHome hoạt động
      </h2>

      {/* Steps */}
      <div className="
        grid w-full grid-cols-1
        overflow-hidden rounded-[28px]
        md:grid-cols-3
      ">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <div
              key={step.number}
              className={`
                flex min-h-[250px] flex-col
                gap-[14px] p-7
                sm:min-h-[280px] sm:p-9
                ${step.background}
              `}
            >
              {/* Icon and Number */}
              <div className="flex items-center gap-3">
                <span className={`
                  flex size-[52px] shrink-0
                  items-center justify-center
                  rounded-2xl
                  ${step.iconBackground}
                `}>
                  <Icon
                    size={24}
                    strokeWidth={2}
                    className={
                      step.number === "03"
                        ? "text-text"
                        : "text-white"
                    }
                    aria-hidden="true"
                  />
                </span>

                <span className={`
                  font-heading text-[44px]
                  font-extrabold leading-none
                  ${step.numberColor}
                `}>
                  {step.number}
                </span>
              </div>

              {/* Title */}
              <h3 className={`
                mt-1 font-heading text-xl
                font-bold leading-tight
                sm:text-[28px]
                ${step.titleColor}
              `}>
                {step.title}
              </h3>

              {/* Description */}
              <p className={`
                max-w-[340px]
                font-sans text-sm leading-[1.6]
                sm:text-[15px]
                ${step.descriptionColor}
              `}>
                {step.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
