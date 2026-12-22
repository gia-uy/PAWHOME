"use client";

/**
 * PawHome - TV1-10 Contact and Report Preview
 * Dev/test only.
 */

import { useRef, useState } from "react";

import {
  Button,
  Select,
  useToast,
} from "@/components/ui";

import { PostDetailView } from "@/components/posts/PostDetailView";

import { ContactButton } from "@/components/posts/ContactButton";

import {
  MockReportButton,
  MockReportProvider,
} from "@/components/posts/MockReportButton";

import {
  createMockContactService,
  type MockContactActor,
} from "@/services/contactMockService";

import {
  mockPosts,
  mockPostAuthors,
} from "@/mocks/posts.mock";

import type { ApiResponse } from "@/types/post";

import type {
  OpenConversation,
  OpenConversationResult,
} from "@/types/postContact";

interface PreviewAccount {
  value: string;
  label: string;
  actor: MockContactActor | null;
}

const accounts: PreviewAccount[] = [
  {
    value: "guest",
    label: "Guest — Chưa đăng nhập",
    actor: null,
  },
  {
    value: "user-a",
    label: "User A — Ngọc Anh",
    actor: {
      _id: mockPostAuthors[0]._id,
      role: "user",
    },
  },
  {
    value: "user-b",
    label: "User B — Gia Huy",
    actor: {
      _id: mockPostAuthors[1]._id,
      role: "user",
    },
  },
  {
    value: "admin",
    label: "Admin — Thu Hà",
    actor: {
      _id: mockPostAuthors[2]._id,
      role: "admin",
    },
  },
  {
    value: "locked",
    label: "User A — Tài khoản bị khóa",
    actor: {
      _id: mockPostAuthors[0]._id,
      role: "user",
      isLocked: true,
    },
  },
];

function fixtureId(
  namespace: "1" | "3",
  index: number,
): string {
  return namespace + index.toString(16).padStart(23, "0");
}

// Chỉ dùng ID để kiểm tra thao tác trên bài không còn công khai.
// Không hiển thị nội dung các bài này.
const unavailablePosts = [
  {
    _id: fixtureId("3", 13),
    authorId: fixtureId("1", 5),
    label: "Bài đã ẩn — Kiểm thử",
  },
  {
    _id: fixtureId("3", 14),
    authorId: fixtureId("1", 6),
    label: "Bài đã xóa — Kiểm thử",
  },
];

const postOptions = [
  ...mockPosts.map((post) => ({
    value: post._id,
    label: `${
      post.status === "completed"
        ? "[Completed] "
        : "[Active] "
    }${post.title}`,
  })),
  ...unavailablePosts.map((post) => ({
    value: post._id,
    label: post.label,
  })),
];

interface PreviewSettings {
  accountKey: string;
  postId: string;
  shouldFail: boolean;
  lockOwner: boolean;
  isAuthLoading: boolean;
}

const initialSettings: PreviewSettings = {
  accountKey: "guest",
  postId: mockPosts[0]._id,
  shouldFail: false,
  lockOwner: false,
  isAuthLoading: false,
};

function getActor(
  accountKey: string,
): MockContactActor | null {
  return accounts.find(
    (account) => account.value === accountKey,
  )?.actor ?? null;
}

function getAuthorId(postId: string): string {
  return (
    mockPosts.find(
      (post) => post._id === postId,
    )?.authorId ??
    unavailablePosts.find(
      (post) => post._id === postId,
    )?.authorId ??
    ""
  );
}

export default function ContactPreviewClient() {
  const [revision, setRevision] = useState(0);

  return (
    <ContactPreviewSession
      key={revision}
      onReset={() => {
        setRevision((value) => value + 1);
      }}
    />
  );
}

function ContactPreviewSession({
  onReset,
}: {
  onReset: () => void;
}) {
  const { toast } = useToast();

  const [settings, setSettings] =
    useState<PreviewSettings>(initialSettings);

  const settingsRef = useRef(initialSettings);

  const requestId = useRef(0);

  const [lastResult, setLastResult] =
    useState<ApiResponse<OpenConversationResult> | null>(
      null,
    );

  const [lastNavigation, setLastNavigation] =
    useState("");

  // Giữ nguyên service qua các lần đổi tài khoản.
  // Các cuộc trò chuyện đã tạo vẫn được lưu trong mock.
  // Khởi tạo Mock Service khi người dùng thực hiện thao tác.
const contactServiceRef = useRef<
  ReturnType<typeof createMockContactService> | null
>(null);

  const actor = getActor(settings.accountKey);

  const selectedPost = mockPosts.find(
    (post) => post._id === settings.postId,
  );

  function updateSettings(
    patch: Partial<PreviewSettings>,
  ) {
    const next = {
      ...settingsRef.current,
      ...patch,
    };

    settingsRef.current = next;
    setSettings(next);

    requestId.current++;

    setLastResult(null);
    setLastNavigation("");
  }

  const openConversation: OpenConversation = async (
  postId,
) => {
  const currentRequest = ++requestId.current;

  setLastResult(null);
  setLastNavigation("");

  // Chỉ khởi tạo trong thao tác người dùng,
  // không truy cập ref trong quá trình render.
  if (!contactServiceRef.current) {
    contactServiceRef.current =
      createMockContactService({
        getActor: () =>
          getActor(settingsRef.current.accountKey),

        shouldFail: () =>
          settingsRef.current.shouldFail,

        isUserLocked: (userId) => {
          const current = settingsRef.current;

          return (
            current.lockOwner &&
            userId === getAuthorId(current.postId)
          );
        },
      });
  }

  const contactService = contactServiceRef.current;

  const result =
    await contactService.openConversation(postId);

  if (requestId.current === currentRequest) {
    setLastResult(result);
  }

  return result;
};

  function handleNavigation(href: string) {
    setLastNavigation(href);

    toast({
      type: "success",
      message: "Đã mở cuộc trò chuyện giả lập.",
    });
  }

  const contactAction = (
    <ContactButton
      key={`contact-${settings.accountKey}`}
      postId={settings.postId}
      authorId={getAuthorId(settings.postId)}
      viewerId={actor?._id ?? null}
      isAuthLoading={settings.isAuthLoading}
      openConversation={openConversation}
      onNavigate={handleNavigation}
    />
  );

  const reportAction = (
    <MockReportButton
    key={`report-${settings.accountKey}`}
      postId={settings.postId}
    />
  );

  return (
    <MockReportProvider
      actor={actor}
      isAuthLoading={settings.isAuthLoading}
      shouldFail={settings.shouldFail}
    >
      {/* Preview controls */}
      <section className="mx-auto w-full max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-20">
        <div className="space-y-5 rounded-card border border-primary bg-card p-5 sm:p-6">

          <div className="space-y-2">
            <h1 className="font-heading text-xl font-bold text-text">
              TV1-10 — Contact & Report Preview
            </h1>

            <p className="font-sans text-sm text-text-muted">
              Chỉ dùng để kiểm thử cục bộ. Không tạo cuộc
              trò chuyện hoặc báo cáo thật.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Tài khoản kiểm thử"
              value={settings.accountKey}
              options={accounts.map((account) => ({
                value: account.value,
                label: account.label,
              }))}
              onChange={(event) =>
                updateSettings({
                  accountKey: event.target.value,
                })
              }
            />

            <Select
              label="Bài đăng kiểm thử"
              value={settings.postId}
              options={postOptions}
              onChange={(event) =>
                updateSettings({
                  postId: event.target.value,
                })
              }
            />
          </div>

          <div className="flex flex-wrap gap-5">

            <label className="flex items-center gap-2 font-sans text-sm">
              <input
                type="checkbox"
                checked={settings.shouldFail}
                onChange={(event) =>
                  updateSettings({
                    shouldFail: event.target.checked,
                  })
                }
                className="accent-primary"
              />
              Mô phỏng lỗi 500
            </label>

            <label className="flex items-center gap-2 font-sans text-sm">
              <input
                type="checkbox"
                checked={settings.lockOwner}
                onChange={(event) =>
                  updateSettings({
                    lockOwner: event.target.checked,
                  })
                }
                className="accent-primary"
              />
              Khóa tài khoản người đăng
            </label>

            <label className="flex items-center gap-2 font-sans text-sm">
              <input
                type="checkbox"
                checked={settings.isAuthLoading}
                onChange={(event) =>
                  updateSettings({
                    isAuthLoading: event.target.checked,
                  })
                }
                className="accent-primary"
              />
              Auth đang tải
            </label>

          </div>

          <Button
            variant="outline"
            onClick={onReset}
          >
            Đặt lại dữ liệu kiểm thử
          </Button>

          <div className="space-y-2 rounded-xl border border-border bg-background p-4">

            <h2 className="font-heading text-base font-bold text-text">
              Kết quả mở cuộc trò chuyện
            </h2>

            {!lastResult && (
              <p className="font-sans text-sm text-text-muted">
                Chưa thực hiện yêu cầu mở cuộc trò chuyện.
              </p>
            )}

            {lastResult && (
              <div
                role="status"
                className="space-y-2 font-sans text-sm"
              >
                {lastResult.success ? (
                  <>
                    <p className="font-semibold text-success">
                      {lastResult.data.isNew
                        ? "Thành công — Cuộc trò chuyện mới"
                        : "Thành công — Cuộc trò chuyện đã tồn tại"}
                    </p>

                    <p className="break-all">
                      Conversation ID:{" "}
                      {lastResult.data.conversationId}
                    </p>
                  </>
                ) : (
                  <p className="text-danger">
                    {lastResult.code}:{" "}
                    {lastResult.message}
                  </p>
                )}
              </div>
            )}

            {lastNavigation && (
              <p className="break-all font-sans text-sm font-semibold text-primary-dark">
                Điều hướng: {lastNavigation}
              </p>
            )}

          </div>
        </div>
      </section>

      {/* Public post detail */}
      {selectedPost ? (
        <PostDetailView
          key={selectedPost._id}
          post={selectedPost}
          contactAction={contactAction}
          reportAction={reportAction}
        />
      ) : (
        <section className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-20">
          <div className="space-y-5 rounded-card border border-border bg-card p-6">

            <h2 className="font-heading text-xl font-bold text-text">
              Bài đăng không còn công khai
            </h2>

            <p className="font-sans text-sm text-text-muted">
              Mô phỏng thao tác từ giao diện cũ sau khi
              bài đăng đã bị ẩn hoặc xóa. Nội dung bài
              đăng không được hiển thị.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {contactAction}
              {reportAction}
            </div>

          </div>
        </section>
      )}
    </MockReportProvider>
  );
}