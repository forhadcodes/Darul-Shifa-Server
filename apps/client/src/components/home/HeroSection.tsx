'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const QUICK_SPECIALTIES = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Dermatology',
  'Orthopedics',
] as const;

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'BMDC-Verified Doctors',
    detail: 'Every specialist license & registration number is reviewed by Darul Shifa admin.',
  },
  {
    icon: CalendarCheck2,
    title: 'Atomic 10-Min Slot Hold',
    detail: 'Zero double-bookings with real-time schedule locking across Dhaka clinics.',
  },
  {
    icon: Video,
    title: 'In-Person & Telehealth',
    detail: 'Visit Square, Apollo, Labaid, United, or Popular — or consult online from home.',
  },
] as const;

export function HeroSection() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    router.push(qs ? `/doctors?${qs}` : '/doctors');
  }

  return (
    <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-primary/[0.06] via-background to-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 size-96 rounded-full bg-brand-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-brand-maroon/12 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="space-y-6 lg:col-span-7"
        >
          <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs font-medium">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            BMDC-Verified Specialist Care · Dhaka &amp; Across Bangladesh
          </Badge>

          <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
            Trusted Medical Care,{' '}
            <span className="text-primary">Booked in Minutes.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Find verified Bangladeshi specialists across leading Dhaka hospitals and
            diagnostic centers. Compare transparent BDT consultation fees, lock your slot
            instantly, and get digital prescriptions.
          </p>

          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Search specialists by specialty, doctor, or city"
            className="rounded-2xl border border-border bg-card p-2.5 shadow-soft"
          >
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Specialty, symptom, or doctor name"
                  aria-label="Specialty, symptom, or doctor name"
                  className="h-11 border-0 bg-muted/50 pl-9 shadow-none focus-visible:bg-background"
                />
              </div>

              <div className="relative sm:col-span-4">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or clinic (e.g. Dhaka)"
                  aria-label="City or clinic"
                  className="h-11 border-0 bg-muted/50 pl-9 shadow-none focus-visible:bg-background"
                />
              </div>

              <Button type="submit" size="lg" className="h-11 w-full sm:col-span-2">
                Search
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Popular:</span>
            {QUICK_SPECIALTIES.map((specialty) => (
              <Link
                key={specialty}
                href={`/doctors?department=${encodeURIComponent(specialty)}`}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {specialty}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild size="lg">
              <Link href="/doctors">
                <Stethoscope className="size-4" aria-hidden="true" />
                Browse All Specialists
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/ai-assistant">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                AI Symptom Triage
              </Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
          className="lg:col-span-5"
        >
          <div className="rounded-2xl border border-primary/15 bg-card/90 p-6 shadow-soft backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-border/70 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Clinical Care Standard
                </p>
                <h2 className="mt-1 text-lg font-bold text-foreground">
                  Why patients trust Darul Shifa
                </h2>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Stethoscope className="size-5" aria-hidden="true" />
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-xl border border-border/70 bg-background/70 p-3.5"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
