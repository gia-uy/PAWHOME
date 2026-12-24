"use client";

import { useAuth } from "@/context/AuthContext";
import { Avatar } from "@/components/ui";

import AdminPostsView from "./AdminPostsView";
import AdminCommentsView from "./AdminCommentsView";

import {
  adminContentService,
} from "@/services/adminContentService";

interface AdminContentPageProps {
  section: "posts" | "comments";
}

export default function AdminContentPage({
  section,
}: AdminContentPageProps) {
  const { user } = useAuth();

  const account = (
    <div className="flex max-w-full min-w-0
      items-center gap-2.5">
      <Avatar
        name={user?.name ?? "Admin"}
        size="md"
      />

      <div className="min-w-0">
        <p className="truncate text-sm
          font-bold text-text">
          {user?.name ?? "Admin"}
        </p>

        <p className="truncate text-xs
          text-text-muted">
          {user?.email}
        </p>
      </div>
    </div>
  );

  if (section === "posts") {
    return (
      <AdminPostsView
        service={adminContentService}
        headerActions={account}
      />
    );
  }

  return (
    <AdminCommentsView
      service={adminContentService}
      headerActions={account}
    />
  );
}