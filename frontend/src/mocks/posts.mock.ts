/**
 * PawHome - Post fixtures
 * Contract v1.4, TV1-03 (Uy).
 *
 * Fictional data only. Not a production seed and not a replacement for User
 * or Upload modules. Location codes come from shared/locations.json 2025-07-01.
 */
import type { OwnerPostDto, PostAuthor, PostDto } from "@/types/post";
import { getMockCommentCount } from "./comments.mock";

export const MOCK_LOCATIONS_VERSION = "2025-07-01";

type MockPostRecord = Omit<PostDto, "author" | "images" | "commentCount"> & {
  imageIds: string[];
  isHidden: boolean;
  deletedAt: string | null;
};

// Minimal upload fixture: only the fields needed to test Posts references.
type MockPostImage = {
  imageId: string;
  uploadedBy: string;
  url: string;
  purpose: "post";
  status: "attached";
};

type Seed = Pick<
  MockPostRecord,
  "type" | "title" | "species" | "gender" | "colors" | "description" |
  "city" | "area" | "createdAt"
> & Partial<Pick<
  MockPostRecord,
  "petName" | "customSpecies" | "breed" | "ageMonths" | "characteristics" |
  "eventDate" | "healthCondition" | "adoptionCondition" | "status" |
  "isHidden" | "deletedAt" | "updatedAt"
>> & {
  authorIndex: number;
  photos: string[];
};

// Separate namespaces and stable 24-hex IDs for users, images and posts.
function fixtureId(namespace: "1" | "2" | "3", index: number): string {
  return namespace + index.toString(16).padStart(23, "0");
}

export const mockPostAuthors: PostAuthor[] = [
  "Ngọc Anh", "Gia Huy", "Thu Hà", "Đức Minh",
  "Lan Chi", "Hoàng Nam", "Minh Thư", "Khánh Linh",
].map((name, index) => ({
  _id: fixtureId("1", index + 1),
  name,
  avatarUrl: null,
}));

const seeds: Seed[] = [
  {
    authorIndex: 0,
    type: "lost",
    title: "Tìm bé mèo Mướp thất lạc",
    petName: "Mướp",
    species: "cat",
    breed: "Mèo ta",
    gender: "male",
    ageMonths: 24,
    colors: ["yellow", "white"],
    characteristics: "Có đốm trắng ở chân trước và đeo vòng cổ.",
    description: "Bé Mướp đi lạc gần khu dân cư. Mong mọi người giúp tìm bé.",
    city: "79",
    area: "26800", // Phường Linh Xuân
    eventDate: "2026-12-14",
    photos: ["cat_01.jpg"],
    createdAt: "2026-12-14T08:00:00.000Z",
  },
  {
    authorIndex: 1,
    type: "found",
    title: "Tìm chủ cho bé mèo vàng trắng",
    species: "cat",
    breed: "Mèo ta",
    gender: "male",
    colors: ["yellow", "white"],
    characteristics: "Có đốm trắng ở chân trước, khá thân người.",
    description: "Mình gặp bé gần khu dân cư và đang chăm sóc tạm thời.",
    city: "79",
    area: "26800", // Phường Linh Xuân
    eventDate: "2026-12-15",
    healthCondition: "Có thể ăn uống bình thường.",
    photos: ["cat_01.jpg"],
    createdAt: "2026-12-15T09:00:00.000Z",
  },
  {
    authorIndex: 2,
    type: "adoption",
    title: "Bé Bông cần một mái nhà mới",
    petName: "Bông",
    species: "rabbit",
    breed: "Thỏ",
    gender: "female",
    ageMonths: 8,
    colors: ["white", "gray"],
    description: "Bé hiền, cần người có thể chăm sóc và dành thời gian cùng bé.",
    city: "79",
    area: "27487", // Phường Tân Mỹ
    healthCondition: "Đang khỏe mạnh.",
    adoptionCondition: "Có không gian nuôi phù hợp và chăm sóc lâu dài.",
    photos: ["rabbit_01.jpg"],
    createdAt: "2026-12-15T10:00:00.000Z",
  },
  {
    authorIndex: 3,
    type: "lost",
    title: "Tìm bé chó Mực đi lạc",
    petName: "Mực",
    species: "dog",
    gender: "male",
    ageMonths: 12,
    colors: ["black", "white"],
    characteristics: "Rất thân thiện, có mảng lông trắng ở ngực.",
    description: "Bé chạy ra ngoài khi mở cửa. Gia đình mong sớm tìm được bé.",
    city: "79",
    area: "26809", // Phường Hiệp Bình
    eventDate: "2026-12-13",
    photos: ["dog_01.jpg"],
    createdAt: "2026-12-13T11:00:00.000Z",
  },
  {
    authorIndex: 4,
    type: "found",
    title: "Nhặt được một bé mèo xám",
    species: "cat",
    gender: "unknown",
    colors: ["gray"],
    characteristics: "Lông xám, nhút nhát khi gặp người lạ.",
    description: "Mình đang giữ bé an toàn và mong tìm được người chủ.",
    city: "79",
    area: "26884", // Phường Gò Vấp
    eventDate: "2026-12-14",
    healthCondition: "Chưa rõ",
    photos: ["cat_02.jpg"],
    createdAt: "2026-12-14T12:00:00.000Z",
  },
  {
    authorIndex: 5,
    type: "adoption",
    title: "Tìm nhà mới cho bé vẹt",
    species: "bird",
    breed: "Vẹt yến phụng",
    gender: "unknown",
    ageMonths: 12,
    colors: ["white", "other"],
    description: "Bé đã quen người và cần một gia đình chăm sóc lâu dài.",
    city: "79",
    area: "26743", // Phường Bến Thành
    healthCondition: "Chưa rõ",
    adoptionCondition: "Có kiến thức chăm sóc chim cảnh.",
    photos: ["bird_01.jpg"],
    createdAt: "2026-12-12T09:00:00.000Z",
  },
  {
    authorIndex: 6,
    type: "adoption",
    title: "Bé Vàng bốn tháng cần được nhận nuôi",
    petName: "Vàng",
    species: "dog",
    breed: "Golden Retriever",
    gender: "male",
    ageMonths: 4,
    colors: ["yellow"],
    description: "Bé rất năng động, cần người yêu thương và chăm sóc ổn định.",
    city: "79",
    area: "25942", // Phường Dĩ An
    healthCondition: "Ăn uống và vận động bình thường.",
    adoptionCondition: "Có thời gian chăm sóc và cho bé vận động.",
    photos: ["dog_03.jpg"],
    createdAt: "2026-12-12T10:00:00.000Z",
  },
  {
    authorIndex: 7,
    type: "lost",
    title: "Tìm bé mèo đi lạc ở Ba Đình",
    species: "cat",
    gender: "female",
    ageMonths: 15,
    colors: ["white", "brown"],
    characteristics: "Có mảng lông nâu ở lưng, hơi nhát người.",
    description: "Gia đình đã tìm quanh khu vực nhưng vẫn chưa thấy bé.",
    city: "01",
    area: "00004", // Phường Ba Đình
    eventDate: "2026-12-11",
    photos: ["cat_03.jpg"],
    createdAt: "2026-12-11T10:00:00.000Z",
  },
  {
    authorIndex: 0,
    type: "found",
    title: "Tìm chủ cho bé chó đi lạc tại Đà Nẵng",
    species: "dog",
    gender: "unknown",
    colors: ["brown", "white"],
    characteristics: "Bé thân thiện và có mảng lông sáng ở ngực.",
    description: "Mình đang giúp bé tìm lại người chủ. Xin liên hệ qua PawHome.",
    city: "48",
    area: "20194", // Phường Hải Vân
    eventDate: "2026-12-15",
    photos: ["dog_02.jpg"],
    createdAt: "2026-12-15T11:00:00.000Z",
  },
  {
    authorIndex: 1,
    type: "lost",
    title: "Bé mèo Nâu đã được tìm thấy",
    petName: "Nâu",
    species: "cat",
    gender: "female",
    colors: ["brown", "white"],
    characteristics: "Mèo nhỏ, có mảng lông trắng.",
    description: "Nhờ mọi người hỗ trợ, gia đình đã tìm được bé an toàn.",
    city: "01",
    area: "00008", // Phường Ngọc Hà
    eventDate: "2026-12-09",
    status: "completed",
    photos: ["cat_03.jpg"],
    createdAt: "2026-12-09T08:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
  },
  {
    authorIndex: 2,
    type: "found",
    title: "Bé chó đã về với chủ",
    species: "dog",
    gender: "male",
    colors: ["brown", "white"],
    characteristics: "Chó trưởng thành rất thân thiện.",
    description: "Chủ của bé đã liên hệ và đến nhận lại bé an toàn.",
    city: "79",
    area: "26929", // Phường Bình Thạnh
    eventDate: "2026-12-09",
    status: "completed",
    photos: ["dog_02.jpg"],
    createdAt: "2026-12-09T09:00:00.000Z",
    updatedAt: "2026-12-11T10:00:00.000Z",
  },
  {
    authorIndex: 3,
    type: "adoption",
    title: "Bé thỏ đã có gia đình mới",
    species: "rabbit",
    gender: "female",
    colors: ["white", "gray"],
    description: "Bé đã tìm được người chăm sóc phù hợp, cảm ơn mọi người.",
    city: "79",
    area: "27073", // Phường Phú Nhuận
    healthCondition: "Khỏe mạnh.",
    status: "completed",
    photos: ["rabbit_01.jpg"],
    createdAt: "2026-12-08T09:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
  },
  {
    // Private fixture to test other/customSpecies and filtering hidden posts.
    // No guinea pig asset exists yet; reuse rabbit photo ONLY for this
    // non-public technical fixture. Replace it if this fixture is displayed.
    authorIndex: 4,
    type: "adoption",
    title: "Fixture kiểm thử bài ẩn cho loài khác",
    species: "other",
    customSpecies: "Chuột lang",
    gender: "unknown",
    colors: ["other"],
    description: "Bài thử nghiệm riêng tư để kiểm tra trường customSpecies.",
    city: "79",
    area: "27343", // Phường Chợ Lớn
    healthCondition: "Chưa rõ",
    isHidden: true,
    photos: ["rabbit_01.jpg"],
    createdAt: "2026-12-10T08:00:00.000Z",
    updatedAt: "2026-12-11T08:00:00.000Z",
  },
  {
    authorIndex: 5,
    type: "lost",
    title: "Fixture kiểm thử bài đã xóa",
    species: "dog",
    gender: "unknown",
    colors: ["brown"],
    characteristics: "Thú cưng có mảng lông nâu.",
    description: "Bản ghi thử nghiệm bị xóa mềm để kiểm tra lọc dữ liệu.",
    city: "48",
    area: "20200", // Phường Hòa Khánh
    eventDate: "2026-12-09",
    deletedAt: "2026-12-10T08:00:00.000Z",
    photos: ["dog_03.jpg"],
    createdAt: "2026-12-09T08:00:00.000Z",
    updatedAt: "2026-12-10T08:00:00.000Z",
  },
];

export const mockPostImages: MockPostImage[] = [];
export const mockPostRecords: MockPostRecord[] = seeds.map((seed, index) => {
  const author = mockPostAuthors[seed.authorIndex];
  const imageIds = seed.photos.map((photo, imageIndex) => {
    const imageId = fixtureId("2", (index + 1) * 10 + imageIndex);
    mockPostImages.push({
      imageId,
      uploadedBy: author._id,
      url: `/images/pets/${photo}`,
      purpose: "post",
      status: "attached",
    });
    return imageId;
  });

  return {
    _id: fixtureId("3", index + 1),
    authorId: author._id,
    type: seed.type,
    title: seed.title,
    petName: seed.petName ?? null,
    species: seed.species,
    customSpecies: seed.customSpecies ?? null,
    breed: seed.breed ?? null,
    gender: seed.gender,
    ageMonths: seed.ageMonths ?? null,
    colors: [...seed.colors],
    characteristics: seed.characteristics ?? null,
    description: seed.description,
    city: seed.city,
    area: seed.area,
    eventDate: seed.eventDate ?? null,
    healthCondition: seed.healthCondition ?? null,
    adoptionCondition: seed.adoptionCondition ?? null,
    imageIds,
    status: seed.status ?? "active",
    isHidden: seed.isHidden ?? false,
    deletedAt: seed.deletedAt ?? null,
    createdAt: seed.createdAt,
    updatedAt: seed.updatedAt ?? seed.createdAt,
  };
});

function toPostDto(record: MockPostRecord): PostDto {
  const author = mockPostAuthors.find(({ _id }) => _id === record.authorId);
  if (!author) throw new Error(`Missing mock author: ${record.authorId}`);

  const images = record.imageIds.map((imageId) => {
    const image = mockPostImages.find((item) => item.imageId === imageId);
    if (!image || image.uploadedBy !== record.authorId) {
      throw new Error(`Invalid mock image reference: ${imageId}`);
    }
    return { imageId: image.imageId, url: image.url };
  });

  const {
    _id, authorId, type, title, petName, species, customSpecies, breed,
    gender, ageMonths, colors, characteristics, description, city, area,
    eventDate, healthCondition, adoptionCondition, status, createdAt, updatedAt,
  } = record;

  return {
    _id, authorId, author: { ...author }, type, title, petName, species,
    customSpecies, breed, gender, ageMonths, colors: [...colors],
    characteristics, description, city, area, eventDate, healthCondition,
    adoptionCondition, images, status,
    commentCount: getMockCommentCount(_id),
    createdAt, updatedAt,
  };
}

// Public DTOs include completed posts, but never hidden/deleted records.
export const mockPosts: PostDto[] = mockPostRecords
  .filter((record) => !record.isHidden && record.deletedAt === null)
  .map(toPostDto);

// The default public list uses active only.
export const mockActivePosts: PostDto[] = mockPosts.filter(
  (post) => post.status === "active",
);

// Owner-only fixture selection (not an authorization mechanism).
export function getMockOwnerPosts(authorId: string): OwnerPostDto[] {
  return mockPostRecords
    .filter((record) => record.authorId === authorId && record.deletedAt === null)
    .map((record) => ({
      ...toPostDto(record),
      isHidden: record.isHidden,
      deletedAt: null,
    }));
}
