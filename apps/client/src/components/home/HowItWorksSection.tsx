import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  FileText,
  SearchCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const STEPS = [
  {
    step: '01',
    title: 'Find Your Specialist',
    description:
      'Filter verified Bangladeshi doctors by department, BDT fee range, Dhaka clinic, or patient rating.',
    icon: SearchCheck,
  },
  {
    step: '02',
    title: 'Lock an Available Slot',
    description:
      'Pick In-Person or Online mode and lock your consultation time with an atomic 10-minute hold.',
    icon: CalendarClock,
  },
  {
    step: '03',
    title: 'Pay Securely in BDT',
    description:
      'Complete Stripe checkout in Bangladeshi Taka and receive a verified invoice with BMDC registration.',
    icon: CreditCard,
  },
  {
    step: '04',
    title: 'Consult & Download Notes',
    description:
      'Complete your clinic or video visit and access prescriptions and consultation notes anytime.',
    icon: FileText,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-2.5">
            Simple 4-Step Flow
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How Darul Shifa Works
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
            From symptom check to confirmed appointment and downloadable medical records —
            built for speed and clarity.
          </p>
        </div>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/how-it-works">
            Full Patient Guide
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.step} className="flex h-full flex-col">
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tracking-widest text-primary/70">
                    STEP {item.step}
                  </span>
                </div>
                <CardTitle className="text-base font-bold text-foreground">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
