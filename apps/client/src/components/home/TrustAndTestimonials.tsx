'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Quote,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const METRICS = [
  { value: '10,000+', label: 'Consultations Completed' },
  { value: '98.4%', label: 'Patient Satisfaction' },
  { value: '100%', label: 'BMDC-Verified Specialists' },
  { value: '5+ Clinics', label: 'Dhaka Partner Hospitals' },
] as const;

const TESTIMONIALS = [
  {
    name: 'Nusrat Jahan',
    location: 'Dhanmondi, Dhaka',
    department: 'Cardiology · In-Person',
    quote:
      'Booking Dr. Ayesha Rahman at Square Hospital took less than two minutes. The slot lock meant zero waiting in line at the reception.',
  },
  {
    name: 'Tariqul Islam',
    location: 'Banani, Dhaka',
    department: 'Neurology · Online',
    quote:
      'My father needed a follow-up migraine review without Dhaka traffic. The online consultation and downloadable prescription PDF worked seamlessly.',
  },
  {
    name: 'Sadia Afrin',
    location: 'Uttara, Dhaka',
    department: 'Pediatrics · In-Person',
    quote:
      'Seeing transparent BDT fees and BMDC registration numbers upfront gave our family real peace of mind when booking a pediatrician.',
  },
  {
    name: 'Mahfuzur Rahman',
    location: 'Gulshan, Dhaka',
    department: 'Orthopedics · In-Person',
    quote:
      'The AI symptom guide pointed me straight to Orthopedics, and my Stripe payment receipt included every clinic detail I needed.',
  },
] as const;

export function TrustAndTestimonials() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = TESTIMONIALS[activeIndex];

  function prevSlide() {
    setActiveIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  }

  function nextSlide() {
    setActiveIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  }

  return (
    <section className="border-t border-border/70 bg-muted/30">
      <div className="mx-auto w-full max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#8B1A1A] via-[#9E2424] to-[#C84A3E] p-7 text-[#FFF8F6] shadow-soft sm:p-10">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/80 uppercase">
                Verified Healthcare Impact
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Trusted by Families Across Bangladesh
              </h2>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
              <ShieldCheck className="size-4" aria-hidden="true" />
              BMDC Credential Audited
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
              >
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs font-medium text-white/85 sm:text-sm">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <Badge variant="secondary">Patient Stories</Badge>
            <h3 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Real experiences from verified visits
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Reviews come from patients who completed appointments across Dhaka partner
              hospitals and telehealth consultations.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={prevSlide}
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={nextSlide}
                aria-label="Next testimonial"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
              <div className="ml-2 flex items-center gap-1.5" role="tablist" aria-label="Testimonial slides">
                {TESTIMONIALS.map((item, idx) => (
                  <button
                    key={item.name}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={`Show testimonial from ${item.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all',
                      idx === activeIndex
                        ? 'w-6 bg-primary'
                        : 'w-2 bg-border hover:bg-primary/40',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card className="min-h-[220px] border-primary/15 bg-card">
              <CardContent className="flex h-full flex-col justify-between p-6 sm:p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.name}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <Quote className="size-7 text-primary/35" aria-hidden="true" />
                      <div className="flex items-center gap-0.5 text-amber-500" aria-label="5 out of 5 stars">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="size-4 fill-current" aria-hidden="true" />
                        ))}
                      </div>
                    </div>

                    <blockquote className="text-base leading-relaxed font-medium text-foreground sm:text-lg">
                      &ldquo;{current.quote}&rdquo;
                    </blockquote>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4">
                      <div>
                        <p className="text-sm font-bold text-foreground">{current.name}</p>
                        <p className="text-xs text-muted-foreground">{current.location}</p>
                      </div>
                      <Badge variant="secondary">{current.department}</Badge>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
