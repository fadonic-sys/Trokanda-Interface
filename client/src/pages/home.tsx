import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/HeroSection";
import { HowItWorks } from "@/components/HowItWorks";
import { FeaturedListings } from "@/components/FeaturedListings";
import { TrustSection } from "@/components/TrustSection";
import { CTASection } from "@/components/CTASection";
import { AiRecommendations } from "@/components/AiRecommendations";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        {isAuthenticated && (
          <div className="container max-w-6xl">
            <AiRecommendations />
          </div>
        )}
        <HowItWorks />
        <FeaturedListings />
        <TrustSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
