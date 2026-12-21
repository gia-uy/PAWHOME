import { z } from "zod";

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(80, "Tên tối đa 80 ký tự."),
  phone: z.string().refine((value) => !value || /^\+?\d{7,15}$/.test(value), "Số điện thoại cần 7–15 chữ số, có thể bắt đầu bằng +."),
  bio: z.string().max(300, "Giới thiệu tối đa 300 ký tự."),
});

export const profilePatchSchema = z.object({
  name: profileFormSchema.shape.name.optional(),
  phone: z.union([profileFormSchema.shape.phone, z.null()]).optional(),
  bio: z.union([profileFormSchema.shape.bio, z.null()]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Cần ít nhất một trường để cập nhật.");

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
