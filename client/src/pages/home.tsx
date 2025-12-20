import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/HeroSection";
import { HowItWorks } from "@/components/HowItWorks";
import { FeaturedListings } from "@/components/FeaturedListings";
import { TrustSection } from "@/components/TrustSection";
import { CTASection } from "@/components/CTASection";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <HowItWorks />
        <FeaturedListings />
        <TrustSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
