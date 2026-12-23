import { ProfileWorkspace } from "@/components/layout/ProfileWorkspace";
import SavedPostsView from "@/components/saved-posts/SavedPostsView";

export const dynamic = "force-dynamic";

export default function SavedPostsPage() {
  return (
    <ProfileWorkspace active="saved">
      <SavedPostsView embedded />
    </ProfileWorkspace>
  );
}