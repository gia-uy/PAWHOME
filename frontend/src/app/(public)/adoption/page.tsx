import ServerPostList from "@/components/posts/ServerPostList";

export const revalidate = 60;

export default function Page() {
  return <ServerPostList type="adoption" />;
}