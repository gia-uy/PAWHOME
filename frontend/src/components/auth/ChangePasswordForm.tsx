"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
} from "react";

import {
  useForm,
  type UseFormRegisterReturn,
} from "react-hook-form";

import {
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import {
  Button,
  Input,
  useToast,
} from "@/components/ui";

import { useAuth } from "@/context/AuthContext";
import { changePassword } from "@/services/authService";
import { changePasswordResolver } from "@/schemas/auth.schema";
import type { ChangePasswordInput } from "@/types/auth";

type PasswordFieldProps = {
  label: string;
  placeholder: string;
  registration: UseFormRegisterReturn;
  autoComplete: "current-password" | "new-password";
  error?: string;
  readOnly: boolean;
};

function PasswordField({
  label,
  placeholder,
  registration,
  autoComplete,
  error,
  readOnly,
}: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-sm font-semibold text-text"
      >
        {label}
        <span className="ml-1 text-danger">*</span>
      </label>

      <div className="relative">
        <Input
          {...registration}
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          readOnly={readOnly}
          error={error}
          className="pr-12 [&::-ms-reveal]:hidden"
        />

        <button
          type="button"
          disabled={readOnly}
          onClick={() => setVisible((value) => !value)}
          aria-label={
            visible
              ? `Ẩn ${label.toLowerCase()}`
              : `Hiện ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          className="absolute right-1 top-0 flex h-11 w-11 items-center justify-center rounded-button text-text-muted hover:text-primary-dark disabled:opacity-50"
        >
          {visible ? (
            <EyeOff size={19} aria-hidden="true" />
          ) : (
            <Eye size={19} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export function ChangePasswordForm() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const inFlight = useRef(false);

  const [complete, setComplete] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,

    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<ChangePasswordInput>({
    resolver: changePasswordResolver,

    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },

    mode: "onTouched",
    reValidateMode: "onChange",
  });

  async function submit(
    input: ChangePasswordInput,
  ) {
    clearErrors();

    const result = await changePassword(input);

    if (!result.success) {
      let focused = false;

      for (const error of result.errors) {
        if (
          error.field === "currentPassword" ||
          error.field === "newPassword" ||
          error.field === "confirmPassword"
        ) {
          setError(
            error.field,
            {
              type: "server",
              message: error.message,
            },
            {
              shouldFocus: !focused,
            },
          );

          focused = true;
        }
      }

      if (!focused) {
        setError("root.server", {
          type: result.code,
          message: result.message,
        });
      }

      return;
    }

    reset();
    setComplete(true);

    toast({
      type: "success",
      message:
        "Đổi mật khẩu thành công. Vui lòng đăng nhập lại.",
    });

    try {
      await auth.logout();
    } catch {
      // Backend đã xác nhận đổi mật khẩu thành công.
      // Tải lại trang để loại bỏ trạng thái phiên trong bộ nhớ.
      window.location.replace("/login");
      return;
    }

    router.replace("/login");
  }

  function cancel() {
    if (inFlight.current) return;

    reset();
    clearErrors();

    window.location.hash = "thong-tin";
  }

  if (complete) {
    return (
      <div
        id="bao-mat"
        role="status"
        className="space-y-3 rounded-card border border-success bg-success-soft p-5 sm:p-7"
      >
        <ShieldCheck
          size={30}
          aria-hidden="true"
          className="text-success"
        />

        <h1 className="font-heading text-2xl font-bold">
          Đã đổi mật khẩu
        </h1>

        <p>
          Các phiên đăng nhập đã bị thu hồi.
          Vui lòng đăng nhập lại bằng mật khẩu mới.
        </p>

        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-button bg-primary-dark px-4 py-2 font-bold text-white"
        >
          Đến trang đăng nhập
        </Link>
      </div>
    );
  }

  if (auth.isLoading) {
    return (
      <p
        id="bao-mat"
        role="status"
        className="rounded-card border border-border bg-white p-5"
      >
        Đang kiểm tra phiên đăng nhập…
      </p>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <div
        id="bao-mat"
        className="rounded-card border border-border bg-white p-5 sm:p-7"
      >
        <h1 className="font-heading text-2xl font-bold">
          Đổi mật khẩu
        </h1>

        <p className="mt-2">
          Bạn cần đăng nhập để đổi mật khẩu.
        </p>

        <Link
          href="/login?returnTo=%2Fprofile%23bao-mat"
          className="mt-3 inline-flex min-h-11 items-center font-bold text-primary-dark underline"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <section
      id="bao-mat"
      className="min-w-0 rounded-card border border-border bg-white p-5 sm:p-7 lg:p-9"
    >
      <div className="mb-7">
        <h1 className="font-heading text-3xl font-bold">
          Đổi mật khẩu
        </h1>
      </div>

      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <form
          noValidate
          aria-label="Đổi mật khẩu PawHome"
          aria-busy={isSubmitting}
          className="min-w-0 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();

            if (inFlight.current) return;

            inFlight.current = true;

            void handleSubmit(submit)(event)
              .catch(() => {
                setError("root.server", {
                  type: "server",
                  message:
                    "Không thể hoàn thành yêu cầu. Vui lòng thử lại.",
                });
              })
              .finally(() => {
                inFlight.current = false;
              });
          }}
          onChange={() => clearErrors("root")}
        >
          <PasswordField
            label="Mật khẩu hiện tại"
            placeholder="Nhập mật khẩu hiện tại"
            registration={register("currentPassword")}
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            readOnly={isSubmitting}
          />

          <div className="space-y-2">
            <PasswordField
              label="Mật khẩu mới"
              placeholder="Nhập mật khẩu mới"
              registration={register("newPassword", {
                deps: ["confirmPassword"],
              })}
              autoComplete="new-password"
              error={
  errors.newPassword?.message ===
  "Mật khẩu phải dài từ 8 đến 72 byte UTF-8."
    ? "Vui lòng nhập từ 8 đến 72 ký tự không dấu."
    : errors.newPassword?.message
}
              readOnly={isSubmitting}
            />

          </div>

          <PasswordField
            label="Xác nhận mật khẩu mới"
            placeholder="Nhập lại mật khẩu mới"
            registration={register("confirmPassword")}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            readOnly={isSubmitting}
          />

          <Link
            href="/forgot-password"
            className="inline-block text-sm font-bold text-primary-dark hover:underline"
          >
            Quên mật khẩu?
          </Link>

          {errors.root?.server?.message && (
            <p
              role="alert"
              className="rounded-input border border-danger bg-secondary-soft p-3 text-sm text-danger"
            >
              {errors.root.server.message}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <Button
              type="submit"
              isLoading={isSubmitting}
            >
              Cập nhật mật khẩu
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={cancel}
            >
              Hủy
            </Button>
          </div>
        </form>

        <aside className="rounded-card border border-border bg-background p-5 sm:p-6">
          <ShieldCheck
            size={24}
            aria-hidden="true"
            className="mb-3 text-primary"
          />

          <h2 className="font-heading text-xl font-bold">
            Lưu ý bảo mật
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-text-muted">
            Sau khi đổi mật khẩu, các phiên đăng nhập
            trên mọi thiết bị sẽ bị thu hồi. Bạn cần
            đăng nhập lại bằng mật khẩu mới.
          </p>
        </aside>
      </div>
    </section>
  );
}