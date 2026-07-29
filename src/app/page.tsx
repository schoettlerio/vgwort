import { AudienceSection } from "@/components/marketing/AudienceSection";
import { CtaSection } from "@/components/marketing/CtaSection";
import { DisclaimerSection } from "@/components/marketing/DisclaimerSection";
import { FeaturesSection } from "@/components/marketing/FeaturesSection";
import { HeroSection } from "@/components/marketing/HeroSection";
import { HowItWorksSection } from "@/components/marketing/HowItWorksSection";
import { PricingSection } from "@/components/marketing/PricingSection";
import { ProblemSection } from "@/components/marketing/ProblemSection";
import { ResponsibilitySection } from "@/components/marketing/ResponsibilitySection";
import { WordPressTeaserSection } from "@/components/marketing/WordPressTeaserSection";
import { Footer, SiteHeader } from "@/components/layout/Header";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <ProblemSection />
        <FeaturesSection />
        <HowItWorksSection />
        <AudienceSection />
        <WordPressTeaserSection />
        <PricingSection compact />
        <ResponsibilitySection />
        <DisclaimerSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
