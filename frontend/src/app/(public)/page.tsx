import HeroSection from "@/components/home/HeroSection";
import CategorySection from "@/components/home/CategorySection";
import LatestPostsSection from "@/components/home/LatestPostsSection";
import CreatePostBanner from "@/components/home/CreatePostBanner";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import { getHomeStatistics } from "@/services/postServerService";

export const revalidate = 60;

export default async function HomePage() {
  const stats = await getHomeStatistics();

  return (
    <>
      <HeroSection stats={stats} />

      <CategorySection stats={stats} />

      <LatestPostsSection />

      <CreatePostBanner />

      <HowItWorksSection />
    </>
  );
}