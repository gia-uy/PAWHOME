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

export const genderLabels: Record<PostGender, string> = {
  male: "Đực",
  female: "Cái",
  unknown: "Chưa rõ giới tính",
};

export const colorLabels: Record<PostColor, string> = {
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

export function formatPetAge(
  ageMonths: number | null,
): string {
  if (ageMonths === null) {
    return "";
  }

  if (ageMonths >= 12) {
    return `${Math.floor(ageMonths / 12)} tuổi${
      ageMonths % 12
        ? ` ${ageMonths % 12} tháng`
        : ""
    }`;
  }

  return `${ageMonths} tháng`;
}

export function getPetInfo(post: PostDto): string {
  const species = post.species === "other" ? post.customSpecies ?? speciesLabels.other : speciesLabels[post.species];
  const animal = post.breed?.trim() || species;
  const color = post.colors.map((value) => colorLabels[value]).join(", ");
  const age = formatPetAge(post.ageMonths);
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
