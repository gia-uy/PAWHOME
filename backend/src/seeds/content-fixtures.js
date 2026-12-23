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

export const USER_006 = "690000000000000000000006";
export const USER_007 = "690000000000000000000007";
export const USER_008 = "690000000000000000000008";
export const USER_009 = "690000000000000000000009";
export const USER_010 = "690000000000000000000010";
export const USER_011 = "690000000000000000000011";
export const USER_012 = "690000000000000000000012";
export const USER_013 = "690000000000000000000013";
export const USER_014 = "690000000000000000000014";
export const USER_015 = "690000000000000000000015";
export const seedUserId = (number) => `69${String(number).padStart(22, "0")}`;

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
    characteristics: "Lông vàng trắng, thân hình nhỏ.",
    description:
      "Bé Mướp đi lạc khi ra ngoài. Gia đình đang tìm kiếm và rất mong nhận được thông tin từ mọi người.",
  },
  {
    type: "lost",
    title: "Tìm bé chó đi lạc",
    species: "dog",
    colors: ["brown", "white"],
    image: "dog_01.jpg",
    authorId: USER_006,
    daysAgo: 5,
    characteristics:
      "Lông nâu trắng, dễ nhận biết qua màu lông.",
    description:
      "Bé chó đi lạc khi được đưa ra ngoài. Nếu mọi người nhìn thấy bé, xin liên hệ qua PawHome để gia đình đến đón.",
  },
  {
    type: "lost",
    title: "Đã tìm thấy bé mèo Bông",
    species: "cat",
    colors: ["gray", "white"],
    image: "cat_03.jpg",
    authorId: USER_1,
    daysAgo: 7,
    characteristics: "Lông xám trắng.",
    description:
      "Bé Bông đã được tìm thấy và trở về nhà an toàn. Cảm ơn mọi người đã hỗ trợ tìm kiếm.",
  },
  {
    type: "lost",
    title: "Tìm bé chó lông đen",
    species: "dog",
    colors: ["black"],
    image: "dog_03.jpg",
    authorId: USER_006,
    daysAgo: 4,
    characteristics: "Bộ lông đen, dễ nhận diện.",
    description:
      "Gia đình đang tìm một bé chó lông đen đi lạc trong khu vực. Mong mọi người hỗ trợ cung cấp thông tin.",
  },
  {
    type: "found",
    title: "Tìm chủ cho bé mèo vàng trắng",
    species: "cat",
    colors: ["yellow", "white"],
    image: "cat_02.jpg",
    authorId: USER_2,
    daysAgo: 1,
    characteristics:
      "Lông vàng trắng, chưa thấy vòng cổ.",
    description:
      "Mình tìm thấy một bé mèo đi lang thang và đang tạm thời chăm sóc bé. Mong tìm được chủ nhân của bé.",
  },
  {
    type: "found",
    title: "Nhặt được bé chó nâu trắng",
    species: "dog",
    colors: ["brown", "white"],
    image: "dog_02.jpg",
    authorId: USER_007,
    daysAgo: 2,
    characteristics: "Lông nâu trắng.",
    description:
      "Mình gặp bé chó khi đi qua khu vực này. Hiện tại bé đang được chăm sóc tạm thời trong lúc chờ tìm chủ.",
  },
  {
    type: "found",
    title: "Bé mèo vàng trắng đã về với chủ",
    species: "cat",
    colors: ["yellow", "white"],
    image: "cat_05_1.jpg",

    // Bài đăng có đủ 5 ảnh để kiểm thử Gallery.
    extraImages: [
      "cat_05_2.jpg",
      "cat_05_3.jpg",
      "cat_05_4.jpg",
      "cat_05_5.jpg",
    ],

    authorId: USER_2,
    daysAgo: 3,
    characteristics:
      "Lông vàng trắng, ngực và chân màu trắng.",
    description:
      "Chủ nhân đã liên hệ và đón bé về nhà. Cảm ơn cộng đồng PawHome đã giúp chia sẻ thông tin.",
  },
  {
    type: "found",
    title: "Tìm chủ cho bé chim đi lạc",
    species: "bird",
    colors: ["yellow"],
    image: "bird_01.jpg",
    authorId: USER_008,
    daysAgo: 1,
    characteristics: "Bộ lông màu vàng.",
    description:
      "Mình phát hiện một bé chim đi lạc và đang giữ bé ở nơi an toàn. Mong người nuôi liên hệ để nhận lại.",
  },
  {
    type: "adoption",
    title: "Tìm mái nhà mới cho bé thỏ",
    species: "rabbit",
    colors: ["white"],
    image: "rabbit_01.jpg",
    authorId: USER_009,
    description:
      "Bé thỏ cần một gia đình mới có thời gian chăm sóc và dành không gian sinh hoạt phù hợp cho bé.",
    healthCondition: "Ăn uống bình thường.",
    adoptionCondition:
      "Có không gian nuôi thỏ sạch sẽ và chế độ ăn phù hợp.",
  },
  {
    type: "adoption",
    title: "Tìm người nhận nuôi bé chó trắng",
    species: "dog",
    colors: ["white"],
    image: "dog_05.jpg",

    // Bài đăng có 2 ảnh.
    extraImages: [
      "dog_05_2.jpg",
    ],

    authorId: USER_007,
    description:
      "Bé chó nhỏ có bộ lông trắng mềm mại, đang tìm một gia đình có thể chăm sóc lâu dài.",
    healthCondition: "Tình trạng sức khỏe ổn định.",
    adoptionCondition:
      "Có thời gian chăm sóc, vệ sinh và chải lông cho bé.",
  },
  {
    type: "adoption",
    title: "Bé chó đã được nhận nuôi",
    species: "dog",
    colors: ["brown", "white"],
    image: "dog_04.jpg",
    authorId: USER_010,
    description:
      "Bé Corgi đã tìm được mái nhà mới. Cảm ơn mọi người đã quan tâm và hỗ trợ.",
    healthCondition:
      "Sinh hoạt và ăn uống bình thường.",
    adoptionCondition:
      "Có điều kiện chăm sóc và cho bé vận động thường xuyên.",
  },
  {
    type: "adoption",
    title: "Tìm gia đình yêu thương cho bé mèo",
    species: "cat",
    colors: ["brown", "black", "white"],
    image: "cat_04.jpg",

    // Bài đăng có 3 ảnh.
    extraImages: [
      "cat_04_2.jpg",
      "cat_04_3.jpg",
    ],

    authorId: USER_011,
    description:
      "Bé mèo mướp trắng đang tìm một gia đình mới có thể nuôi dưỡng và chăm sóc lâu dài.",
    healthCondition:
      "Đang được chăm sóc ổn định.",
    adoptionCondition:
      "Có môi trường sống an toàn và cam kết chăm sóc lâu dài.",
  },
];

export const postSeedFixtures = rows.map(
  (row, index) => {
    const number = index + 1;
    const adoption = row.type === "adoption";

    const postId = seedObjectId("71", number);
    const uploadId = seedObjectId("72", number);

    // Giữ nguyên ID ảnh đầu tiên đã bàn giao.
    // Các ảnh bổ sung dùng ID riêng, ổn định.
    const uploads = [
      row.image,
      ...(row.extraImages ?? []),
    ].map((image, imageIndex) => ({
      uploadId:
        imageIndex === 0
          ? uploadId
          : seedObjectId(
              "72",
              100 + number * 10 + imageIndex
            ),

      image,
      authorId: row.authorId,
    }));

    const areaIndex =
      index % Math.min(areas.length, 2);

    return {
      postId,
      uploadId,
      image: row.image,
      authorId: row.authorId,
      uploads,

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
          : row.characteristics,

        description:
          `${row.description} (Bài đăng minh họa PawHome.)`,

        city: city.code,
        area: areas[areaIndex].code,

        eventDate: adoption
          ? null
          : eventDate(row.daysAgo),

        healthCondition: adoption
          ? row.healthCondition
          : null,

        adoptionCondition: adoption
          ? row.adoptionCondition
          : null,

        imageIds: uploads.map(
          item => item.uploadId
        ),

        status: [3, 7, 11].includes(number)
          ? "completed"
          : "active",

        isHidden: [4, 10].includes(number),
        deletedAt: null,
      },
    };
  }
);

// Danh sách toàn bộ ảnh cần khởi tạo.
export const uploadSeedFixtures =
  postSeedFixtures.flatMap(
    fixture => fixture.uploads
  );
