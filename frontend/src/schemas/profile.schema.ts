import { z } from "zod";
import { isValidLocation } from "@/lib/locations";

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(80, "Tên tối đa 80 ký tự."),
  phone: z.string().refine((value) => !value || /^\+?\d{7,15}$/.test(value), "Số điện thoại cần 7–15 chữ số, có thể bắt đầu bằng +."),
  bio: z.string().max(300, "Giới thiệu tối đa 300 ký tự."),
  city: z.string(),
  area: z.string(),
}).superRefine((value, context) => {
  if (!value.city && !value.area) return;
  if (!isValidLocation(value.city, value.area)) context.addIssue({ code: "custom", path: ["area"], message: "Chọn tỉnh/thành và xã/phường hợp lệ." });
});

export const profilePatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.union([z.string().refine((value) => !value || /^\+?\d{7,15}$/.test(value)), z.null()]).optional(),
  bio: z.union([z.string().max(300), z.null()]).optional(),
  avatarId: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.null()]).optional(),
  city: z.union([z.string(), z.null()]).optional(),
  area: z.union([z.string(), z.null()]).optional(),
}).strict().superRefine((value, context) => {
  if (!Object.keys(value).length) context.addIssue({ code: "custom", path: ["profile"], message: "Cần ít nhất một trường để cập nhật." });
  if (value.city === undefined && value.area === undefined) return;
  if (value.city === null && value.area === null) return;
  if (typeof value.city !== "string" || typeof value.area !== "string" || !isValidLocation(value.city, value.area)) context.addIssue({ code: "custom", path: ["area"], message: "Chọn tỉnh/thành và xã/phường hợp lệ." });
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
