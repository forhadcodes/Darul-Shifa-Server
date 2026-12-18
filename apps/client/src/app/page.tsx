import { DepartmentsSection } from '@/components/home/DepartmentsSection';
import { FeaturedSpecialists } from '@/components/home/FeaturedSpecialists';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { TrustAndTestimonials } from '@/components/home/TrustAndTestimonials';

export default function HomePage() {
  return (
    <main className="bg-background">
      <HeroSection />
      <FeaturedSpecialists />
      <DepartmentsSection />
      <HowItWorksSection />
      <TrustAndTestimonials />
    </main>
  );
}
