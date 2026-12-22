"use client";

import { useState } from "react";

import {
  Button,
  Select,
} from "@/components/ui";

import MyPostsView
  from "@/components/posts/MyPostsView";

import {
  createMockPostStatusService,
  type StatusPreviewFailure,
} from "@/services/postStatusMockService";

const failureOptions = [
  {
    value: "none",
    label: "Thành công",
  },
  {
    value: "403",
    label: "403 - Không có quyền",
  },
  {
    value: "404",
    label: "404 - Không tìm thấy",
  },
  {
    value: "500",
    label: "500 - Lỗi hệ thống",
  },
  {
    value: "network",
    label: "Lỗi kết nối mạng",
  },
];

export default function StatusPreviewClient() {
  const [runtime, setRuntime] = useState(
    () => createMockPostStatusService()
  );

  const [failureMode, setFailureMode] =
    useState<StatusPreviewFailure>("none");

  const [slowResponse, setSlowResponse] =
    useState(false);

  const [revision, setRevision] =
    useState(0);

  function resetPreview() {
    setRuntime(createMockPostStatusService());
    setFailureMode("none");
    setSlowResponse(false);
    setRevision((value) => value + 1);
  }

  return (
    <>
      <section
        className="mx-auto mt-6 max-w-6xl
          space-y-4 rounded-card border
          border-border bg-card p-5"
      >
        <h2 className="text-xl font-bold text-text">
          TV1-11 - Status Preview
        </h2>

        <p className="text-sm text-text-muted">
          Chỉ dành cho kiểm thử development.
          Không kết nối API hoặc Auth thật.
        </p>

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:max-w-xs">
            <Select
              label="Giả lập kết quả cập nhật"
              options={failureOptions}
              value={failureMode}
              onChange={(event) => {
                const value =
                  event.target.value as StatusPreviewFailure;

                setFailureMode(value);
                runtime.setFailureMode(value);
              }}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={slowResponse}
              onChange={(event) => {
                const checked =
                  event.target.checked;

                setSlowResponse(checked);
                runtime.setSlowResponse(checked);
              }}
            />

            Phản hồi chậm (2,5 giây)
          </label>

          <Button
            variant="outline"
            onClick={resetPreview}
          >
            Reset dữ liệu
          </Button>
        </div>
      </section>

      <MyPostsView
        key={revision}
        service={runtime.service}
      />
    </>
  );
}