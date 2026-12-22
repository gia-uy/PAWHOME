"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import Link from "next/link";
import { Button, Input, Textarea } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { updateProfile } from "@/actions/profileActions";
import { profileFormSchema, type ProfileFormValues } from "@/schemas/profile.schema";
import { AvatarPicker } from "./AvatarPicker";
import { provinces, wardsFor } from "@/lib/locations";
import { deletePendingImage, uploadImage } from "@/services/uploadService";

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
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const pendingAvatarId = useRef<string | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const { register, handleSubmit, reset, setValue, control, setError, clearErrors, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileFormValues>({ resolver, defaultValues: { name: "", phone: "", bio: "", city: "", area: "" }, mode: "onTouched" });
  useEffect(() => { if (auth.user) reset({ name: auth.user.name, phone: auth.user.phone ?? "", bio: auth.user.bio ?? "", city: auth.user.city ?? "", area: auth.user.area ?? "" }); }, [auth.user, reset]);
  const city = useWatch({ control, name: "city" });
  const cityField = register("city");
  function selectAvatar(file: File | null) {
    if (pendingAvatarId.current) { void deletePendingImage(pendingAvatarId.current); pendingAvatarId.current = null; }
    setAvatarFile(file);
    if (file) setRemoveAvatar(false);
  }
  function removeCurrentAvatar() {
    selectAvatar(null);
    setRemoveAvatar(true);
  }

  async function submit(input: ProfileFormValues) {
    setNotice(""); clearErrors("root");
    let token = auth.accessToken;
    if (!token) return;
    const patch: { name: string; phone: string | null; bio: string | null; city: string | null; area: string | null; avatarId?: string | null } = { name: input.name, phone: input.phone || null, bio: input.bio || null, city: input.city || null, area: input.area || null };
    if (avatarFile) {
      if (!pendingAvatarId.current) {
        let uploaded = await uploadImage(avatarFile, "avatar");
        if (!uploaded.success && ["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(uploaded.code)) {
          const refreshed = await auth.refreshSession();
          if (refreshed.success) { token = refreshed.data.accessToken; uploaded = await uploadImage(avatarFile, "avatar"); }
        }
        if (!uploaded.success) { setError("root.server", { type: uploaded.code, message: uploaded.message }); return; }
        pendingAvatarId.current = uploaded.data.imageId;
      }
      patch.avatarId = pendingAvatarId.current ?? undefined;
    }
    if (removeAvatar) patch.avatarId = null;
    let result = await updateProfile(patch, token);
    if (!result.success && ["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(result.code)) {
      const refreshed = await auth.refreshSession();
      if (refreshed.success) { token = refreshed.data.accessToken; result = await updateProfile(patch, token); }
    }
    if (!result.success) {
      for (const issue of result.errors) if (["name", "phone", "bio", "city", "area"].includes(issue.field)) setError(issue.field as keyof ProfileFormValues, { type: "server", message: issue.message });
      setError("root.server", { type: result.code, message: result.message });
      return;
    }
    pendingAvatarId.current = null;
    setAvatarFile(null);
    setRemoveAvatar(false);
    setAvatarVersion((value) => value + 1);
    const refreshedUser = await auth.refreshUser();
    if (!refreshedUser.success) { setNotice("Đã lưu hồ sơ, nhưng chưa thể tải lại thông tin. Hãy thử tải lại trang."); return; }
    reset({ name: refreshedUser.data.name, phone: refreshedUser.data.phone ?? "", bio: refreshedUser.data.bio ?? "", city: refreshedUser.data.city ?? "", area: refreshedUser.data.area ?? "" });
    setNotice("Đã lưu thông tin hồ sơ.");
  }

  if (auth.isLoading) return <p role="status">Đang tải hồ sơ…</p>;
  if (!auth.isAuthenticated || !auth.user) return <p>Bạn cần <Link href="/login?returnTo=%2Fprofile" className="underline">đăng nhập</Link> để xem hồ sơ.</p>;
  return <form id="thong-tin" noValidate aria-busy={isSubmitting} onSubmit={(event) => { event.preventDefault(); if (inFlight.current) return; inFlight.current = true; void handleSubmit(submit)(event).finally(() => { inFlight.current = false; }); }} className="space-y-4 rounded-card border border-border bg-white p-5 sm:p-7">
    <h2 className="font-heading text-xl font-bold">Thông tin cá nhân</h2>
    <Input label="Email" value={auth.user.email} readOnly />
    <Input {...register("name")} label="Tên hiển thị" required error={errors.name?.message} />
    <Input {...register("phone")} label="Số điện thoại" type="tel" error={errors.phone?.message} />
    <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Tỉnh/thành phố<select {...cityField} value={city} onChange={(event) => { void cityField.onChange(event); setValue("area", "", { shouldDirty: true, shouldValidate: true }); }} className="mt-1 block w-full rounded-input border border-border bg-white p-3"><option value="">Chưa chọn</option>{provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}</select></label><label className="text-sm font-bold">Xã/phường<select {...register("area")} disabled={!city} className="mt-1 block w-full rounded-input border border-border bg-white p-3"><option value="">Chưa chọn</option>{wardsFor(city).map((ward) => <option key={ward.code} value={ward.code}>{ward.name}</option>)}</select></label></div>
    {errors.area?.message && <p role="alert" className="text-sm text-danger">{errors.area.message}</p>}
    <Textarea {...register("bio")} label="Giới thiệu" error={errors.bio?.message} />
    <AvatarPicker key={`${auth.user.avatarId ?? "none"}-${avatarVersion}`} name={auth.user.name} currentUrl={auth.user.avatarUrl} disabled={isSubmitting} removeCurrent={removeAvatar} onSelect={selectAvatar} onRemove={removeCurrentAvatar} />
    {errors.root?.server?.message && <p role="alert" className="text-danger">{errors.root.server.message}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className="flex gap-3"><Button type="button" variant="outline" disabled={(!isDirty && !avatarFile && !removeAvatar) || isSubmitting} onClick={() => { reset({ name: auth.user!.name, phone: auth.user!.phone ?? "", bio: auth.user!.bio ?? "", city: auth.user!.city ?? "", area: auth.user!.area ?? "" }); selectAvatar(null); setRemoveAvatar(false); setAvatarVersion((value) => value + 1); setNotice(""); }}>Hủy thay đổi</Button><Button type="submit" disabled={!isDirty && !avatarFile && !removeAvatar} isLoading={isSubmitting}>Lưu thay đổi</Button></div>
  </form>;
}
