import type { PostColor, PostDto, PostGender, PostSpecies, PostStatus, PostType } from "@/types/post";

export const postTypeLabels: Record<PostType, string> = {
  lost: "Thất lạc",
  found: "Tìm chủ",
  adoption: "Nhận nuôi",
};

export const speciesLabels: Record<PostSpecies, string> = {
  dog: "Chó",
  cat: "Mèo",
  bird: "Chim",
  rabbit: "Thỏ",
  hamster: "Hamster",
  other: "Khác",
};

const genderLabels: Record<PostGender, string> = {
  male: "Đực",
  female: "Cái",
  unknown: "Chưa rõ giới tính",
};

const colorLabels: Record<PostColor, string> = {
  white: "Trắng",
  black: "Đen",
  yellow: "Vàng",
  brown: "Nâu",
  gray: "Xám",
  orange: "Cam",
  cream: "Kem",
  other: "Khác",
};

const statusLabels: Record<PostType, Record<PostStatus, string>> = {
  lost: { active: "Đang tìm kiếm", completed: "Đã tìm thấy" },
  found: { active: "Đang tìm chủ", completed: "Đã về với chủ" },
  adoption: { active: "Đang tìm người nhận nuôi", completed: "Đã được nhận nuôi" },
};

export function getPostStatusLabel(post: PostDto): string {
  return statusLabels[post.type][post.status];
}

export function getPetInfo(post: PostDto): string {
  const species = post.species === "other" ? post.customSpecies ?? speciesLabels.other : speciesLabels[post.species];
  const animal = post.breed?.trim() || species;
  const color = post.colors.map((value) => colorLabels[value]).join(", ");
  const age = post.ageMonths === null ? "" : post.ageMonths >= 12
    ? `${Math.floor(post.ageMonths / 12)} tuổi${post.ageMonths % 12 ? ` ${post.ageMonths % 12} tháng` : ""}`
    : `${post.ageMonths} tháng`;
  return [animal, color, genderLabels[post.gender], age].filter(Boolean).join(" · ");
}

export function getAuthorInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? `${words[0][0]}${words[words.length - 1]?.[0] ?? ""}` : words[0]?.slice(0, 2) ?? "?").toLocaleUpperCase("vi-VN");
}

// Absolute date avoids time-dependent hydration differences.
export function formatPostDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}
