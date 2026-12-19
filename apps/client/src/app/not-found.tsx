import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Hospital,
  House,
  PhoneCall,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const QUICK_LINKS = [
  {
    href: '/doctors',
    label: 'Doctors Directory',
    description: 'Search BMDC-verified specialists',
    icon: Stethoscope,
  },
  {
    href: '/clinics',
    label: 'Partner Clinics',
    description: 'Hospitals and diagnostics in Dhaka',
    icon: Hospital,
  },
  {
    href: '/how-it-works',
    label: 'How It Works',
    description: 'Patient and specialist guides',
    icon: BookOpen,
  },
  {
    href: '/ai-assistant',
    label: 'AI Assistant',
    description: 'Check symptoms and find a department',
    icon: Sparkles,
  },
] as const;

export default function NotFound() {
  return (
    <main className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 size-72 rounded-full bg-brand-maroon/10 blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:py-24">
        <Badge variant="secondary" className="mb-5 gap-1.5">
          <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
          404 · Page Not Found
        </Badge>

        <p
          aria-hidden="true"
          className="text-7xl font-black tracking-tighter text-primary/90 sm:text-8xl"
        >
          404
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          This page needs a second opinion
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          The page you are looking for may have moved, been removed, or the link might have a
          typo. Let&apos;s get you back to verified care.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/">
              <House className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/doctors">
              Find a Doctor
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/contact">
              <PhoneCall className="size-4" aria-hidden="true" />
              Contact Support
            </Link>
          </Button>
        </div>

        <Card className="mt-10 w-full text-left">
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-lg border border-border/70 p-3.5 transition-all hover:border-primary/35 hover:bg-secondary/40"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {item.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <p className="mt-8 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Tip: use the browser Back button to return to where you came from.
        </p>
      </div>
    </main>
  );
}
