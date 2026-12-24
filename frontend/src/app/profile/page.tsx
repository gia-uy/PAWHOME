"use client";

import { useSyncExternalStore } from "react";

import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { ProfileWorkspace } from "@/components/layout/ProfileWorkspace";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { ProfileForm } from "@/components/remaining/ProfileForm";
import { MyReports } from "@/components/reports/MyReports";

type ProfileSection =
  | "information"
  | "reports"
  | "password";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);

  return () => {
    window.removeEventListener(
      "hashchange",
      callback,
    );
  };
}

function getSection(): ProfileSection {
  switch (window.location.hash) {
    case "#bao-cao":
      return "reports";

    case "#bao-mat":
      return "password";

    default:
      return "information";
  }
}

function getServerSection(): ProfileSection {
  return "information";
}

export default function Page() {
  const section = useSyncExternalStore(
    subscribe,
    getSection,
    getServerSection,
  );

  return (
    <AuthenticatedMainLayout>
      <ProfileWorkspace active={section}>
        <div hidden={section !== "information"}>
          <div className="mb-5">
            <h1 className="font-heading text-3xl font-bold">
              Thông tin cá nhân
            </h1>

            <p className="mt-1 text-sm text-text-muted">
              Cập nhật hồ sơ để người khác dễ
              liên hệ với bạn hơn.
            </p>
          </div>

          <ProfileForm />
        </div>

        {section === "reports" && (
          <MyReports />
        )}

        {section === "password" && (
          <ChangePasswordForm />
        )}
      </ProfileWorkspace>
    </AuthenticatedMainLayout>
  );
}