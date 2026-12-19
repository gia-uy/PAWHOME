import Link from "next/link";
import { PawPrint } from "lucide-react";

export default function PostNotFound() {
  return (
    <section
      className="mx-auto flex max-w-2xl flex-col
        items-center px-6 py-24 text-center"
    >
      <PawPrint
        size={56}
        className="mb-4 text-primary"
        aria-hidden="true"
      />

      <h1 className="font-heading text-6xl font-extrabold">
        404
      </h1>

      <h2 className="mt-3 font-heading text-2xl font-bold">
        Không tìm thấy bài đăng
      </h2>

      <p className="mt-3 text-text-muted">
        Bài đăng không tồn tại hoặc không còn
        được hiển thị công khai.
      </p>

      <Link
        href="/"
        className="mt-6 rounded-button bg-primary
          px-6 py-3 font-bold text-white
          hover:bg-primary-dark"
      >
        Về trang chủ
      </Link>
    </section>
  );
}