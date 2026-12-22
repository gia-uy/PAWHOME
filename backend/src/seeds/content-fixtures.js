/**
 * PawHome - Content seed fixtures
 * TV1 - Uy
 */

import mongoose from "mongoose";
import { readFileSync } from "node:fs";

const ALLOWED_DATABASES = new Set([
  "pawhome_tv1_dev",
  "pawhome_tv2_dev",
  "pawhome_integration",
]);

export const USER_1 = "690000000000000000000002";
export const USER_2 = "690000000000000000000003";

export function assertContentSeedTarget() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Không chạy seed trong production.");
  }

  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB chưa kết nối.");
  }

  const databaseName =
    mongoose.connection.db.databaseName;

  if (!ALLOWED_DATABASES.has(databaseName)) {
    throw new Error("Database không được phép chạy seed.");
  }
}

export function seedObjectId(prefix, index) {
  return `${prefix}${String(index).padStart(22, "0")}`;
}

const locations = JSON.parse(
  readFileSync(
    new URL(
      "../../../shared/locations.json",
      import.meta.url
    ),
    "utf8"
  ).replace(/^\uFEFF/, "")
);

const city =
  locations.provinces.find(
    item => item.code === "79"
  ) ?? locations.provinces[0];

const areas = city.wards;

function eventDate(daysAgo) {
  const todayVN = new Date(
    Date.now() + 7 * 60 * 60 * 1000
  ).toISOString().slice(0, 10);

  const date = new Date(
    `${todayVN}T00:00:00.000Z`
  );

  date.setUTCDate(
    date.getUTCDate() - daysAgo
  );

  return date;
}

// 4 lost, 4 found, 4 adoption.
const rows = [
  {
    type: "lost",
    title: "Tìm bé mèo Mướp thất lạc",
    species: "cat",
    colors: ["yellow", "white"],
    image: "cat_01.jpg",
    authorId: USER_1,
    daysAgo: 3,
  },
  {
    type: "lost",
    title: "Tìm bé chó đi lạc",
    species: "dog",
    colors: ["brown", "white"],
    image: "dog_01.jpg",
    authorId: USER_2,
    daysAgo: 5,
  },
  {
    type: "lost",
    title: "Đã tìm thấy bé mèo Bông",
    species: "cat",
    colors: ["gray", "white"],
    image: "cat_03.jpg",
    authorId: USER_1,
    daysAgo: 7,
  },
  {
    type: "lost",
    title: "Tìm bé chó lông đen",
    species: "dog",
    colors: ["black"],
    image: "dog_03.jpg",
    authorId: USER_2,
    daysAgo: 4,
  },
  {
    type: "found",
    title: "Tìm chủ cho bé mèo vàng trắng",
    species: "cat",
    colors: ["yellow", "white"],
    image: "cat_02.jpg",
    authorId: USER_2,
    daysAgo: 1,
  },
  {
    type: "found",
    title: "Nhặt được bé chó nâu trắng",
    species: "dog",
    colors: ["brown", "white"],
    image: "dog_02.jpg",
    authorId: USER_1,
    daysAgo: 2,
  },
  {
    type: "found",
    title: "Bé mèo xám đã về với chủ",
    species: "cat",
    colors: ["gray", "white"],
    image: "cat_03.jpg",
    authorId: USER_2,
    daysAgo: 3,
  },
  {
    type: "found",
    title: "Tìm chủ cho bé chim đi lạc",
    species: "bird",
    colors: ["yellow"],
    image: "bird_01.jpg",
    authorId: USER_1,
    daysAgo: 1,
  },
  {
    type: "adoption",
    title: "Tìm mái nhà mới cho bé thỏ",
    species: "rabbit",
    colors: ["white"],
    image: "rabbit_01.jpg",
    authorId: USER_1,
  },
  {
    type: "adoption",
    title: "Bé mèo cần người nhận nuôi",
    species: "cat",
    colors: ["yellow", "white"],
    image: "cat_01.jpg",
    authorId: USER_2,
  },
  {
    type: "adoption",
    title: "Bé chó đã được nhận nuôi",
    species: "dog",
    colors: ["brown"],
    image: "dog_02.jpg",
    authorId: USER_1,
  },
  {
    type: "adoption",
    title: "Tìm gia đình yêu thương cho bé mèo",
    species: "cat",
    colors: ["gray", "white"],
    image: "cat_03.jpg",
    authorId: USER_2,
  },
];

export const postSeedFixtures = rows.map(
  (row, index) => {
    const number = index + 1;
    const adoption = row.type === "adoption";

    const postId = seedObjectId("71", number);
    const uploadId = seedObjectId("72", number);

    const areaIndex =
      index % Math.min(areas.length, 2);

    return {
      postId,
      uploadId,
      image: row.image,
      authorId: row.authorId,

      data: {
        _id: postId,
        authorId: row.authorId,
        type: row.type,
        title: row.title,
        species: row.species,
        gender: "unknown",
        colors: row.colors,

        characteristics: adoption
          ? null
          : "Có màu lông như ảnh minh họa.",

        description:
          `${row.title}. Dữ liệu mẫu phục vụ kiểm thử PawHome.`,

        city: city.code,
        area: areas[areaIndex].code,

        eventDate: adoption
          ? null
          : eventDate(row.daysAgo),

        healthCondition: adoption
          ? "Sức khỏe ổn định."
          : null,

        adoptionCondition: adoption
          ? "Có điều kiện chăm sóc thú cưng phù hợp."
          : null,

        imageIds: [uploadId],

        status: [3, 7, 11].includes(number)
          ? "completed"
          : "active",

        isHidden: [4, 10].includes(number),
        deletedAt: null,
      },
    };
  }
);