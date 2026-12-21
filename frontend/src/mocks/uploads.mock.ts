import type { UploadDto } from "@/types/upload";

/**
 * Fixtures for frontend development and testing only.
 * Never submit these image IDs to the real Upload API.
 */

export const mockUploads: UploadDto[] = [
  {
    imageId: "400000000000000000000001",
    publicId: "mock/posts/cat_01",
    url: "/images/pets/cat_01.jpg",
    purpose: "post",
    format: "jpg",
    size: 139176,
    width: 800,
    height: 600,
    status: "pending",
  },
  {
    imageId: "400000000000000000000002",
    publicId: "mock/posts/dog_01",
    url: "/images/pets/dog_01.jpg",
    purpose: "post",
    format: "jpg",
    size: 169414,
    width: 800,
    height: 600,
    status: "attached",
  },
  {
    imageId: "400000000000000000000003",
    publicId: "mock/avatar/test-avatar",
    url: "/images/pets/cat_02.jpg",
    purpose: "avatar",
    format: "jpg",
    size: 284466,
    width: 400,
    height: 400,
    status: "pending",
  },
  {
    imageId: "400000000000000000000004",
    publicId: "mock/chat/private-image",
    url: null,
    purpose: "chat",
    format: "jpg",
    size: 102400,
    width: 800,
    height: 600,
    status: "pending",
  },
];