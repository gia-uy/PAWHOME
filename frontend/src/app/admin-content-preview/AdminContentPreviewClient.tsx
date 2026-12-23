"use client";

import { useState } from "react";
import Link from "next/link";

import {
  FileText,
  Flag,
  House,
  LogOut,
  MessageCircle,
  PawPrint,
  Shield,
  Users,
} from "lucide-react";

import {
  Avatar,
  Button,
  Select,
} from "@/components/ui";

import AdminPostsView from
  "@/components/admin/AdminPostsView";

import AdminCommentsView from
  "@/components/admin/AdminCommentsView";

import {
  createAdminContentMockService,
  type AdminMockScenario,
} from "@/services/adminContentMockService";

type Section = "posts" | "comments";

const initialScenario: AdminMockScenario = {
  role: "admin",
  failure: "none",
};

const menuClass = `
  flex w-full items-center gap-3
  rounded-button px-4 py-3
  text-left text-sm transition-colors
`;

export default function AdminContentPreviewClient() {
  const [section, setSection] =
    useState<Section>("posts");

  const [scenario, setScenario] =
    useState<AdminMockScenario>(
      initialScenario
    );

  const [service, setService] = useState(
    () => createAdminContentMockService(
      initialScenario
    )
  );

  const [revision, setRevision] = useState(0);

  function changeScenario(
    next: AdminMockScenario
  ) {
    service.setScenario(next);
    setScenario(next);
  }

  function resetFixtures() {
    setService(
      createAdminContentMockService(scenario)
    );

    setRevision((value) => value + 1);
  }

  return (
    <div
      className="flex min-h-screen flex-col
        bg-background md:flex-row"
    >
      {/* Sidebar mô phỏng chỉ dành cho preview */}
      <aside
        className="flex w-full shrink-0
          flex-col bg-text p-5 text-white
          md:w-[260px]"
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-10 items-center
              justify-center rounded-xl
              bg-white text-primary-dark"
          >
            <PawPrint size={25} />
          </div>

          <span className="font-logo text-2xl">
            Paw<span className="text-accent">Home</span>
          </span>
        </div>

        <div
          className="mt-7 flex w-fit
            items-center gap-1.5 rounded-full
            bg-primary-dark px-3 py-1 text-xs"
        >
          <Shield size={14} />
          ADMIN
        </div>

        <nav
          aria-label="Menu quản trị thử nghiệm"
          className="mt-7 space-y-1"
        >
          <button
            type="button"
            disabled
            title="Thuộc phạm vi TV2"
            className={`${menuClass}
              cursor-not-allowed opacity-60`}
          >
            <Users size={19} />
            Tài khoản
          </button>

          <button
            type="button"
            onClick={() => setSection("posts")}
            aria-pressed={section === "posts"}
            className={`${menuClass} ${
              section === "posts"
                ? "bg-primary-dark font-bold"
                : "hover:bg-white/10"
            }`}
          >
            <FileText size={19} />
            Bài đăng
          </button>

          <button
            type="button"
            onClick={() => setSection("comments")}
            aria-pressed={section === "comments"}
            className={`${menuClass} ${
              section === "comments"
                ? "bg-primary-dark font-bold"
                : "hover:bg-white/10"
            }`}
          >
            <MessageCircle size={19} />
            Bình luận
          </button>

          <button
            type="button"
            disabled
            title="Thuộc phạm vi TV2"
            className={`${menuClass}
              cursor-not-allowed opacity-60`}
          >
            <Flag size={19} />
            Báo cáo vi phạm
          </button>
        </nav>

        <div className="mt-auto space-y-4 pt-10">
          <Link
            href="/"
            className={`${menuClass}
              text-white/90 hover:bg-white/10`}
          >
            <House size={19} />
            Về trang người dùng
          </Link>

          <button
            type="button"
            onClick={() =>
              changeScenario({
                ...scenario,
                role: "guest",
              })
            }
            className={`${menuClass}
              text-secondary hover:bg-white/10`}
          >
            <LogOut size={19} />
            Đăng xuất thử nghiệm
          </button>
        </div>
      </aside>

      {/* Nội dung Admin của TV1 */}
      <main
        className="relative min-w-0 flex-1
          p-4 sm:p-6 lg:p-9"
      >
        <div
          className="absolute right-9 top-10
            hidden items-center gap-2.5 xl:flex"
        >
          <Avatar name="Admin PawHome" />

          <div>
            <p className="text-sm font-bold">
              Admin PawHome
            </p>

            <p className="text-xs text-text-muted">
              Tài khoản thử nghiệm
            </p>
          </div>
        </div>

        {/* Mock quyền truy cập */}
        {scenario.role === "guest" ? (
          <div
            role="status"
            className="rounded-card border
              border-border bg-card p-8"
          >
            <h1
              className="font-heading text-h2
                font-bold"
            >
              Bạn cần đăng nhập
            </h1>

            <p className="mt-2 text-text-muted">
              Phiên đăng nhập giả lập đã kết thúc.
            </p>
          </div>
        ) : scenario.role === "user" ? (
          <div
            role="alert"
            className="rounded-card border
              border-danger/20 bg-card p-8"
          >
            <h1
              className="font-heading text-h2
                font-bold"
            >
              Không có quyền truy cập
            </h1>

            <p className="mt-2 text-text-muted">
              403 — Trang này chỉ dành cho Admin.
            </p>
          </div>
        ) : (
          <div
            key={`${section}-${scenario.failure}-${revision}`}
          >
            {section === "posts" ? (
              <AdminPostsView service={service} />
            ) : (
              <AdminCommentsView service={service} />
            )}
          </div>
        )}

        {/* Công cụ kiểm thử, không có trên UI thật */}
        <section
          className="mt-8 rounded-card
            border border-dashed border-border
            bg-card/60 p-4"
        >
          <p className="mb-3 text-xs font-bold
            text-text-muted">
            DEVELOPMENT PREVIEW — Dữ liệu Mock
          </p>

          <div
            className="flex flex-wrap
              items-end gap-3"
          >
            <div className="w-full sm:w-44">
              <Select
                label="Vai trò"
                value={scenario.role}
                options={[
                  {
                    value: "admin",
                    label: "Admin",
                  },
                  {
                    value: "user",
                    label: "Người dùng",
                  },
                  {
                    value: "guest",
                    label: "Khách",
                  },
                ]}
                onChange={(event) =>
                  changeScenario({
                    ...scenario,
                    role: event.target.value as AdminMockScenario["role"],
                  })
                }
              />
            </div>

            <div className="w-full sm:w-56">
              <Select
                label="Kịch bản API"
                value={scenario.failure}
                options={[
                  {
                    value: "none",
                    label: "Bình thường",
                  },
                  {
                    value: "list",
                    label: "Lỗi tải danh sách",
                  },
                  {
                    value: "mutation",
                    label: "Lỗi khi thao tác",
                  },
                ]}
                onChange={(event) =>
                  changeScenario({
                    ...scenario,
                    failure: event.target.value as AdminMockScenario["failure"],
                  })
                }
              />
            </div>

            <Button
              variant="outline"
              onClick={resetFixtures}
            >
              Đặt lại dữ liệu Mock
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}