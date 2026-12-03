import HeroSection from "@/components/Home/HeroSection";
import FeatureCardsSection from "@/components/Home/FeatureCardsSection";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <HeroSection />
      <FeatureCardsSection />
    </div>
  );
}
