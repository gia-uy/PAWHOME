"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { changePassword } from "@/services/authService";
import { changePasswordResolver } from "@/schemas/auth.schema";
import type { ChangePasswordInput } from "@/types/auth";

export function ChangePasswordForm() {
  const auth = useAuth();
  const inFlight = useRef(false);
  const [complete, setComplete] = useState(false);
  const { register, handleSubmit, setError, clearErrors, reset,
    formState: { errors, isSubmitting } } = useForm<ChangePasswordInput>({
    resolver: changePasswordResolver,
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onTouched", reValidateMode: "onChange",
  });

  async function submit(input: ChangePasswordInput) {
    clearErrors();
    const result = await changePassword(input);
    if (!result.success) {
      let focused = false;
      for (const error of result.errors) {
        if (error.field === "currentPassword" || error.field === "newPassword" || error.field === "confirmPassword") {
          setError(error.field, { type: "server", message: error.message }, { shouldFocus: !focused });
          focused = true;
        }
      }
      setError("root.server", { type: result.code, message: result.message });
      return;
    }
    reset();
    await auth.logout();
    setComplete(true);
  }

  if (complete) return <div id="bao-mat" role="status" className="space-y-3 rounded-card border border-success bg-success-soft p-5 sm:p-7">
    <h2 className="font-heading text-xl font-bold">Đã đổi mật khẩu</h2>
    <p>Các phiên đăng nhập đã bị thu hồi. Hãy đăng nhập lại bằng mật khẩu mới.</p>
    <Link href="/login" className="inline-flex min-h-11 items-center rounded-button bg-primary-dark px-4 py-2 font-bold text-white">Đến trang đăng nhập</Link>
  </div>;

  if (auth.isLoading) return <p id="bao-mat" role="status" className="rounded-card border border-border bg-white p-5">Đang kiểm tra phiên đăng nhập…</p>;
  if (!auth.isAuthenticated) return <div id="bao-mat" className="rounded-card border border-border bg-white p-5 sm:p-7">
    <h2 className="font-heading text-xl font-bold">Đổi mật khẩu</h2>
    <p className="mt-2">Bạn cần đăng nhập để đổi mật khẩu.</p>
    <Link href="/login?returnTo=%2Fprofile%23bao-mat" className="mt-2 inline-flex min-h-11 items-center font-bold text-primary-dark underline">Đăng nhập</Link>
  </div>;

  return <form id="bao-mat" noValidate aria-label="Đổi mật khẩu PawHome" aria-busy={isSubmitting}
    onSubmit={(event) => { event.preventDefault(); if (inFlight.current) return; inFlight.current = true;
      void handleSubmit(submit)(event).finally(() => { inFlight.current = false; }); }}
    onChange={() => clearErrors("root")} className="space-y-4 rounded-card border border-border bg-white p-5 shadow-sm sm:p-7">
    <h2 className="font-heading text-xl font-bold">Đổi mật khẩu</h2>
    <p className="text-sm text-text-muted">Nhập mật khẩu hiện tại để bảo vệ tài khoản. Sau khi đổi, bạn cần đăng nhập lại.</p>
    <Input {...register("currentPassword")} label="Mật khẩu hiện tại" type="password" autoComplete="current-password" required readOnly={isSubmitting} error={errors.currentPassword?.message} />
    <div className="grid gap-4 sm:grid-cols-2">
      <Input {...register("newPassword", { deps: ["confirmPassword"] })} label="Mật khẩu mới" type="password" autoComplete="new-password" required readOnly={isSubmitting} error={errors.newPassword?.message} />
      <Input {...register("confirmPassword")} label="Xác nhận mật khẩu mới" type="password" autoComplete="new-password" required readOnly={isSubmitting} error={errors.confirmPassword?.message} />
    </div>
    <p className="text-xs text-text-muted">8–72 byte UTF-8, có chữ và số.</p>
    {errors.root?.server?.message && <p role="alert" className="rounded-input border border-danger bg-secondary-soft p-3 text-sm">{errors.root.server.message}</p>}
    <Button type="submit" variant="outline" isLoading={isSubmitting}>Đổi mật khẩu</Button>
  </form>;
}
