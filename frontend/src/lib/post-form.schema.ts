import { z } from "zod";

import {
  provinces,
  getWards,
} from "@/lib/locations";

import type {
  CreatePostPayload,
  UpdatePostPayload,
  OwnerPostDto,
} from "@/types/post";


// Các giá trị theo hợp đồng v1.4

export const POST_TYPES = [
  "lost",
  "found",
  "adoption",
] as const;

export const POST_SPECIES = [
  "dog",
  "cat",
  "bird",
  "rabbit",
  "hamster",
  "other",
] as const;

export const POST_GENDERS = [
  "male",
  "female",
  "unknown",
] as const;

export const POST_COLORS = [
  "white",
  "black",
  "yellow",
  "brown",
  "gray",
  "orange",
  "cream",
  "other",
] as const;

// Ngày hiện tại theo múi giờ Việt Nam

function todayInVietnam() {
  return new Date(
    Date.now() + 7 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 10);
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value <= todayInVietnam()
  );
}

function optionalText(max: number) {
  return z.string()
    .trim()
    .max(max, `Tối đa ${max} ký tự.`);
}

// Schema dùng chung cho form tạo và sửa bài

export const petFormSchema = z.object({
  type: z.enum(POST_TYPES),

  title: z.string()
    .trim()
    .min(5, "Tiêu đề phải có ít nhất 5 ký tự.")
    .max(100, "Tiêu đề tối đa 100 ký tự."),

  petName: optionalText(80),

  species: z.enum(POST_SPECIES),

  customSpecies: optionalText(80),

  breed: optionalText(80),

  gender: z.enum(POST_GENDERS),

  ageMonths: z.string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        (
          /^\d+$/.test(value) &&
          Number.isInteger(Number(value))
        ),
      "Tuổi phải là số nguyên không âm."
    ),

  colors: z.array(z.enum(POST_COLORS))
    .min(1, "Chọn ít nhất một màu.")
    .max(8, "Chỉ được chọn tối đa 8 màu.")
    .refine(
      (values) =>
        new Set(values).size === values.length,
      "Không được chọn màu trùng nhau."
    ),

  characteristics: optionalText(500),

  description: z.string()
    .trim()
    .min(10, "Mô tả phải có ít nhất 10 ký tự.")
    .max(2000, "Mô tả tối đa 2000 ký tự."),

  city: z.string()
    .min(1, "Vui lòng chọn tỉnh/thành phố."),

  area: z.string()
    .min(1, "Vui lòng chọn xã/phường/đặc khu."),

  eventDate: z.string(),

  healthCondition: optionalText(500),

  adoptionCondition: optionalText(500),

  imageIds: z.array(
    z.string().regex(
      /^[0-9a-fA-F]{24}$/,
      "ID ảnh không hợp lệ."
    )
  )
    .min(1, "Cần ít nhất một ảnh.")
    .max(5, "Chỉ được sử dụng tối đa 5 ảnh.")
    .refine(
      (ids) =>
        new Set(
          ids.map((id) => id.toLowerCase())
        ).size === ids.length,
      "Không được sử dụng ảnh trùng nhau."
    ),

}).superRefine((values, ctx) => {
  function addError(
    field: keyof typeof values,
    message: string
  ) {
    ctx.addIssue({
      code: "custom",
      path: [field],
      message,
    });
  }

  // Kiểm tra loài khác

  if (
    values.species === "other" &&
    values.customSpecies.length < 2
  ) {
    addError(
      "customSpecies",
      "Vui lòng nhập tên loài, ít nhất 2 ký tự."
    );
  }

  if (
    values.species !== "other" &&
    values.customSpecies !== ""
  ) {
    addError(
      "customSpecies",
      "Chỉ nhập tên loài khi chọn loài khác."
    );
  }

  // Kiểm tra tỉnh và xã/phường

  const validCity = provinces.some(
    (province) => province.code === values.city
  );

  if (!validCity) {
    addError(
      "city",
      "Tỉnh/thành phố không hợp lệ."
    );
  }

  if (
    !getWards(values.city).some(
      (ward) => ward.code === values.area
    )
  ) {
    addError(
      "area",
      "Khu vực không thuộc tỉnh/thành phố đã chọn."
    );
  }

  // Điều kiện dành cho bài thất lạc và tìm chủ

  if (
    values.type === "lost" ||
    values.type === "found"
  ) {
    if (!values.characteristics) {
      addError(
        "characteristics",
        "Vui lòng nhập đặc điểm nhận dạng."
      );
    }

    if (!isValidDate(values.eventDate)) {
      addError(
        "eventDate",
        "Ngày xảy ra không hợp lệ hoặc nằm trong tương lai."
      );
    }

    if (values.adoptionCondition !== "") {
      addError(
        "adoptionCondition",
        "Chỉ áp dụng với bài nhận nuôi."
      );
    }
  }

  // Điều kiện dành cho bài nhận nuôi

  if (values.type === "adoption") {
    if (!values.healthCondition) {
      addError(
        "healthCondition",
        "Vui lòng nhập tình trạng sức khỏe."
      );
    }

    if (values.eventDate !== "") {
      addError(
        "eventDate",
        "Bài nhận nuôi không sử dụng ngày xảy ra."
      );
    }
  }
});

// Kiểu dữ liệu sử dụng trong React Hook Form

export type PetFormValues = z.infer<
  typeof petFormSchema
>;

// Giá trị mặc định của form

export const defaultPetFormValues: PetFormValues = {
  type: "lost",
  title: "",

  petName: "",
  species: "dog",
  customSpecies: "",
  breed: "",

  gender: "unknown",
  ageMonths: "",
  colors: [],

  characteristics: "",
  description: "",

  city: "",
  area: "",

  eventDate: "",

  healthCondition: "",
  adoptionCondition: "",

  imageIds: [],
};

// Chuỗi trống chuyển thành null trước khi gửi API

function textOrNull(value: string) {
  return value.trim() || null;
}

function toEditableFields(
  values: PetFormValues
): Omit<CreatePostPayload, "type"> {
  return {
    title: values.title.trim(),

    petName: textOrNull(values.petName),

    species: values.species,

    customSpecies:
      values.species === "other"
        ? textOrNull(values.customSpecies)
        : null,

    breed: textOrNull(values.breed),

    gender: values.gender,

    ageMonths:
      values.ageMonths.trim() === ""
        ? null
        : Number(values.ageMonths),

    colors: values.colors,

    characteristics:
      textOrNull(values.characteristics),

    description: values.description.trim(),

    city: values.city,
    area: values.area,

    eventDate:
      values.type === "adoption"
        ? null
        : values.eventDate,

    healthCondition:
      textOrNull(values.healthCondition),

    adoptionCondition:
      values.type === "adoption"
        ? textOrNull(values.adoptionCondition)
        : null,

    imageIds: values.imageIds.map(
      (id) => id.toLowerCase()
    ),
  };
}

// Chuyển form sang payload tạo bài

export function toCreatePostPayload(
  values: PetFormValues
): CreatePostPayload {
  return {
    type: values.type,
    ...toEditableFields(values),
  };
}

// Chuyển form sang payload chỉnh sửa

export function toUpdatePostPayload(
  values: PetFormValues,
  initialValues?: PetFormValues
): UpdatePostPayload {
  const current = toEditableFields(values);

  if (!initialValues) {
    return current;
  }

  const original = toEditableFields(initialValues);

  return Object.fromEntries(
    Object.entries(current).filter(([key, value]) => {
      const field = key as keyof typeof original;

      return (
        JSON.stringify(value) !==
        JSON.stringify(original[field])
      );
    })
  ) as UpdatePostPayload;
}

export function toPetFormValues(
  post: OwnerPostDto
): PetFormValues {
  return {
    type: post.type,
    title: post.title,

    petName: post.petName ?? "",

    species: post.species,
    customSpecies: post.customSpecies ?? "",
    breed: post.breed ?? "",

    gender: post.gender,

    ageMonths:
      post.ageMonths === null
        ? ""
        : String(post.ageMonths),

    colors: [...post.colors],

    characteristics: post.characteristics ?? "",

    description: post.description,

    city: post.city,
    area: post.area,

    eventDate: post.eventDate ?? "",

    healthCondition: post.healthCondition ?? "",

    adoptionCondition: post.adoptionCondition ?? "",

    imageIds: post.images.map(
      (image) => image.imageId
    ),
  };
}
