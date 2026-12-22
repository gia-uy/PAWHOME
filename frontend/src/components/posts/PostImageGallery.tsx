"use client";

import { useRef, useState } from "react";

import Image from "next/image";

import {
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type { PostImage } from "@/types/post";

interface PostImageGalleryProps {
  images: PostImage[];
  title: string;
}

export function PostImageGallery({
  images,
  title,
}: PostImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] =
    useState(0);

  const [isViewerOpen, setIsViewerOpen] =
    useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const selected =
    images[selectedIndex] ?? images[0];

  if (!selected) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-card bg-cream text-sm text-text-muted">
        Chưa có ảnh
      </div>
    );
  }

  const activeIndex = images.indexOf(selected);

  // Mở ảnh toàn màn hình

  function openViewer() {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) return;

    dialog.showModal();

    setIsViewerOpen(true);
  }

  // Đóng trình xem ảnh

  function closeViewer() {
    dialogRef.current?.close();
  }

  // Chuyển ảnh trong trình xem

  function previousImage() {
    setSelectedIndex(
      (activeIndex - 1 + images.length) %
        images.length,
    );
  }

  function nextImage() {
    setSelectedIndex(
      (activeIndex + 1) % images.length,
    );
  }

  return (
    <div className="min-w-0 space-y-3">

      {/* Ảnh chính trên trang chi tiết */}

      <button
        type="button"
        onClick={openViewer}
        aria-label="Xem ảnh toàn màn hình"
        aria-haspopup="dialog"
        className="
          relative block aspect-[4/3] w-full
          cursor-zoom-in overflow-hidden
          rounded-card bg-cream
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-primary
        "
      >
        <Image
          src={selected.url}
          alt={`${title} - Ảnh ${activeIndex + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />

        {/* Biểu tượng phóng to */}

        <span
          className="
            absolute right-3 top-3
            flex size-9 items-center
            justify-center rounded-full
            bg-black/50 text-white
          "
        >
          <Maximize2
            size={18}
            aria-hidden="true"
          />
        </span>

        {images.length > 1 && (
          <span
            className="
              absolute bottom-3 right-3
              rounded-full bg-card
              px-3 py-1 font-sans text-xs
              font-semibold text-text shadow-sm
            "
          >
            {activeIndex + 1}/{images.length}
          </span>
        )}
      </button>

      {/* Danh sách ảnh thumbnail */}

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((image, index) => {
            const active =
              image.imageId === selected.imageId;

            return (
              <button
                key={image.imageId}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`Xem ảnh ${index + 1}`}
                aria-pressed={active}
                className={`
                  relative aspect-square
                  w-20 shrink-0 overflow-hidden
                  rounded-xl border-2
                  transition-colors
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-primary
                  ${
                    active
                      ? "border-primary"
                      : "border-transparent hover:border-border"
                  }
                `}
              >
                <Image
                  src={image.url}
                  alt={`${title} - Ảnh nhỏ ${index + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox - trình xem ảnh toàn màn hình */}

      <dialog
        ref={dialogRef}
        aria-label={`Xem ảnh ${title}`}
        onClose={() => setIsViewerOpen(false)}
        onKeyDown={(event) => {
          if (images.length <= 1) return;

          if (event.key === "ArrowLeft") {
            event.preventDefault();
            previousImage();
          }

          if (event.key === "ArrowRight") {
            event.preventDefault();
            nextImage();
          }
        }}
        className="
          fixed inset-0 m-0
          h-[100dvh] w-full
          max-h-none max-w-none
          overflow-hidden border-0
          bg-black/95 p-0 text-white
          backdrop:bg-black/95
        "
      >
        <div className="relative h-full w-full">

          {/* Ảnh đầy đủ, không cắt ảnh */}

          <div className="absolute inset-x-4 bottom-14 top-14">
            {isViewerOpen && (
              <Image
                src={selected.url}
                alt={`${title} - Ảnh ${activeIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            )}
          </div>

          {/* Nút đóng */}

          <button
            type="button"
            onClick={closeViewer}
            aria-label="Đóng trình xem ảnh"
            className="
              absolute right-4 top-4 z-10
              flex size-10 items-center
              justify-center rounded-full
              bg-white/15 text-white
              hover:bg-white/30
            "
          >
            <X size={24} aria-hidden="true" />
          </button>

          {images.length > 1 && (
            <>
              {/* Ảnh trước */}

              <button
                type="button"
                onClick={previousImage}
                aria-label="Ảnh trước"
                className="
                  absolute left-4 top-1/2 z-10
                  flex size-10 -translate-y-1/2
                  items-center justify-center
                  rounded-full bg-white/15
                  text-white hover:bg-white/30
                "
              >
                <ChevronLeft
                  size={24}
                  aria-hidden="true"
                />
              </button>

              {/* Ảnh tiếp theo */}

              <button
                type="button"
                onClick={nextImage}
                aria-label="Ảnh tiếp theo"
                className="
                  absolute right-4 top-1/2 z-10
                  flex size-10 -translate-y-1/2
                  items-center justify-center
                  rounded-full bg-white/15
                  text-white hover:bg-white/30
                "
              >
                <ChevronRight
                  size={24}
                  aria-hidden="true"
                />
              </button>

              {/* Số thứ tự ảnh */}

              <p
                aria-live="polite"
                className="
                  absolute inset-x-0 bottom-4
                  text-center font-sans
                  text-sm text-white
                "
              >
                {activeIndex + 1} / {images.length}
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}