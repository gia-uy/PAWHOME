"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import Link from "next/link";
import { Button, Input, Textarea } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { updateProfile } from "@/actions/profileActions";
import { profileFormSchema, type ProfileFormValues } from "@/schemas/profile.schema";
import { AvatarPicker } from "./AvatarPicker";

const resolver: Resolver<ProfileFormValues> = async (values) => {
  const result = profileFormSchema.safeParse(values);
  if (result.success) return { values: result.data, errors: {} };
  return { values: {}, errors: Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0]), { type: "validate", message: issue.message }])) };
};

export function ProfileForm() {
  const auth = useAuth();
  const inFlight = useRef(false);
  const [notice, setNotice] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const { register, handleSubmit, reset, setError, clearErrors, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileFormValues>({ resolver, defaultValues: { name: "", phone: "", bio: "" }, mode: "onTouched" });
  useEffect(() => { if (auth.user) reset({ name: auth.user.name, phone: auth.user.phone ?? "", bio: auth.user.bio ?? "" }); }, [auth.user, reset]);

  async function submit(input: ProfileFormValues) {
    setNotice(""); clearErrors("root");
    let token = auth.accessToken;
    if (!token) return;
    const patch = { name: input.name, phone: input.phone || null, bio: input.bio || null };
    let result = await updateProfile(patch, token);
    if (!result.success && ["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(result.code)) {
      const refreshed = await auth.refreshSession();
      if (refreshed.success) { token = refreshed.data.accessToken; result = await updateProfile(patch, token); }
    }
    if (!result.success) {
      for (const issue of result.errors) if (["name", "phone", "bio"].includes(issue.field)) setError(issue.field as keyof ProfileFormValues, { type: "server", message: issue.message });
      setError("root.server", { type: result.code, message: result.message });
      return;
    }
    const refreshedUser = await auth.refreshUser();
    if (!refreshedUser.success) { setNotice("Đã lưu hồ sơ, nhưng chưa thể tải lại thông tin. Hãy thử tải lại trang."); return; }
    reset({ name: refreshedUser.data.name, phone: refreshedUser.data.phone ?? "", bio: refreshedUser.data.bio ?? "" });
    setNotice(avatarFile ? "Đã lưu thông tin chữ. Ảnh mới vẫn chỉ được xem trước, chưa lưu." : "Đã lưu thông tin hồ sơ.");
  }

  if (auth.isLoading) return <p role="status">Đang tải hồ sơ…</p>;
  if (!auth.isAuthenticated || !auth.user) return <p>Bạn cần <Link href="/login?returnTo=%2Fprofile" className="underline">đăng nhập</Link> để xem hồ sơ.</p>;
  return <form id="thong-tin" noValidate aria-busy={isSubmitting} onSubmit={(event) => { event.preventDefault(); if (inFlight.current) return; inFlight.current = true; void handleSubmit(submit)(event).finally(() => { inFlight.current = false; }); }} className="space-y-4 rounded-card border border-border bg-white p-5 sm:p-7">
    <h2 className="font-heading text-xl font-bold">Thông tin cá nhân</h2>
    <Input label="Email" value={auth.user.email} readOnly />
    <Input {...register("name")} label="Tên hiển thị" required error={errors.name?.message} />
    <Input {...register("phone")} label="Số điện thoại" type="tel" error={errors.phone?.message} />
    <Textarea {...register("bio")} label="Giới thiệu" error={errors.bio?.message} />
    <AvatarPicker name={auth.user.name} currentUrl={auth.user.avatarUrl} disabled={isSubmitting} onSelect={setAvatarFile} />
    {errors.root?.server?.message && <p role="alert" className="text-danger">{errors.root.server.message}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className="flex gap-3"><Button type="button" variant="outline" disabled={!isDirty || isSubmitting} onClick={() => { reset({ name: auth.user!.name, phone: auth.user!.phone ?? "", bio: auth.user!.bio ?? "" }); setNotice(""); }}>Hủy thay đổi</Button><Button type="submit" disabled={!isDirty} isLoading={isSubmitting}>Lưu thay đổi</Button></div>
  </form>;
}
