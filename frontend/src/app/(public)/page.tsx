import HeroSection from "@/components/home/HeroSection";
import CategorySection from "@/components/home/CategorySection";
import LatestPostsSection from "@/components/home/LatestPostsSection";
import CreatePostBanner from "@/components/home/CreatePostBanner";
import HowItWorksSection from "@/components/home/HowItWorksSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />

      <CategorySection />

      <LatestPostsSection />

      <CreatePostBanner />

      <HowItWorksSection />
    </>
  );
}
