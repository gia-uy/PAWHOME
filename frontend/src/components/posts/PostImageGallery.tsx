
"use client";

import { useState } from "react";
import Image from "next/image";
import type { PostImage } from "@/types/post";

interface PostImageGalleryProps {
  images: PostImage[];
  title: string;
}

export function PostImageGallery({
  images,
  title,
}: PostImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selected = images[selectedIndex] ?? images[0];

  if (!selected) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-card bg-cream text-sm text-text-muted">
        Chưa có ảnh
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-cream">
        <Image
          src={selected.url}
          alt={`${title} - Ảnh ${images.indexOf(selected) + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-contain"
        />

        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-card px-3 py-1 font-sans text-xs font-semibold text-text shadow-sm">
            {images.indexOf(selected) + 1}/{images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((image, index) => {
            const active = image.imageId === selected.imageId;

            return (
              <button
                key={image.imageId}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`Xem ảnh ${index + 1}`}
                aria-pressed={active}
                className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "border-primary"
                    : "border-transparent hover:border-border"
                }`}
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
    </div>
  );
}
