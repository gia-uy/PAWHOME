"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { CheckCircle2, Mail, Send, TriangleAlert } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { resendVerificationResolver } from "@/schemas/auth.schema";
import { remainingCooldownSeconds, RESEND_COOLDOWN_MS } from "@/lib/auth-verification";
import type { EmailLinkRequestAction, EmailLinkRequestInput } from "@/types/auth";

const copy = {
  verification: {
    prefix: "auth-resend", label: "Gửi lại email xác minh", cooldown: "Gửi lại sau",
    accepted: "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết xác minh. Vui lòng kiểm tra hộp thư và thư rác.",
  },
  "password-reset": {
    prefix: "auth-forgot", label: "Gửi liên kết đặt lại mật khẩu", cooldown: "Yêu cầu lại sau",
    accepted: "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra hộp thư và thư rác.",
  },
};

interface EmailLinkRequestFormProps {
  purpose: keyof typeof copy;
  requestLink: EmailLinkRequestAction;
  preview?: boolean;
  disabled?: boolean;
}

/** Both email-link endpoints share this form, resolver and absolute cooldown. */
export function EmailLinkRequestForm({ purpose, requestLink, preview = false, disabled = false }: EmailLinkRequestFormProps) {
  const text = copy[purpose];
  const [accepted, setAccepted] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const inFlight = useRef(false);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm<EmailLinkRequestInput>({
    resolver: resendVerificationResolver, defaultValues: { email: "" }, mode: "onTouched", reValidateMode: "onChange",
  });

  useEffect(() => {
    if (!deadline) return;
    const update = () => {
      const seconds = remainingCooldownSeconds(deadline, Date.now());
      setRemaining(seconds);
      if (seconds === 0) clearInterval(timer);
    };
    const timer = setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [deadline]);

  async function submit(input: EmailLinkRequestInput) {
    clearErrors();
    setAccepted(false);
    try {
      const result = await requestLink(input);
      if (!result.success) {
        const emailError = result.errors.find((error) => error.field === "email");
        if (emailError) setError("email", { type: "server", message: emailError.message }, { shouldFocus: true });
        setError("root.server", { type: result.code, message: result.message });
        return;
      }
      setDeadline(Date.now() + RESEND_COOLDOWN_MS);
      setRemaining(RESEND_COOLDOWN_MS / 1000);
      setAccepted(true);
    } catch {
      setError("root.server", { type: "NETWORK_ERROR", message: "Chưa thể xác nhận yêu cầu. Kiểm tra kết nối rồi thử lại." });
    }
  }

  return (
    <form noValidate aria-label={text.label} aria-busy={isSubmitting} className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || inFlight.current || deadline > Date.now()) return;
        inFlight.current = true;
        void handleSubmit(submit)(event).finally(() => { inFlight.current = false; });
      }} onChange={() => clearErrors("root")}>
      <div className="relative">
        <Input {...register("email")} id={`${text.prefix}-email`} label="Email" type="email" autoComplete="email" inputMode="email"
          autoCapitalize="none" spellCheck={false} maxLength={254} required disabled={disabled} readOnly={isSubmitting}
          placeholder="ban@example.com" error={errors.email?.message} className={`h-12 text-base ${purpose === "password-reset" ? "pl-11" : ""}`} />
        {purpose === "password-reset" && <Mail size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />}
      </div>
      {errors.root?.server?.message && <div role="alert" className="flex gap-2 rounded-input border border-danger/25 bg-secondary-soft/50 p-4 text-sm leading-6 text-text">
        <TriangleAlert size={18} className="mt-1 shrink-0 text-danger" aria-hidden="true" /><p>{errors.root.server.message}</p>
      </div>}
      {purpose === "verification" && accepted && <div role="status" className="flex gap-2 rounded-input border border-success/25 bg-success-soft p-4 text-sm leading-6 text-text">
        <CheckCircle2 size={18} className="mt-1 shrink-0 text-success" aria-hidden="true" />
        <p>{preview ? "Đã tiếp nhận yêu cầu thử. Chưa gửi email thật." : text.accepted}</p>
      </div>}
      <Button type="submit" data-testid={`${text.prefix}-submit`} isLoading={isSubmitting} disabled={disabled || remaining > 0}
        className={`min-h-12 w-full bg-primary-dark hover:brightness-95 ${purpose === "password-reset" ? "rounded-full" : ""}`}>
        <Send size={17} aria-hidden="true" /> {isSubmitting ? "Đang gửi yêu cầu…" : remaining > 0 ? `${text.cooldown} ${remaining} giây` : text.label}
      </Button>
      {purpose === "password-reset" && accepted && <div role="status" className="flex gap-3 rounded-card bg-success-soft p-4 text-sm leading-6 text-text">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
        <p>{preview ? "Đã tiếp nhận yêu cầu thử. Chưa gửi email thật." : text.accepted}</p>
      </div>}
      <p className="text-xs leading-5 text-text-muted">Mỗi lần yêu cầu được tiếp nhận cần chờ ít nhất 60 giây trước khi gửi lại.</p>
    </form>
  );
}
