import { FeaturedSpecialists } from '@/components/home/FeaturedSpecialists';
import { HeroSection } from '@/components/home/HeroSection';

export default function HomePage() {
  return (
    <main className="bg-background">
      <HeroSection />
      <FeaturedSpecialists />
    </main>
  );
}
