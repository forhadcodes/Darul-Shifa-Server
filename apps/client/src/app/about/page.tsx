import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Globe,
  HeartHandshake,
  LockKeyhole,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Stethoscope,
  Target,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { initialsFor } from '@/lib/format';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Darul Shifa Doctor Portal connects patients across Bangladesh with BMDC-verified specialists through transparent BDT pricing, secure Stripe payments, and digital medical records.',
};

const STATS = [
  { label: 'BMDC-Verified Specialists', value: '12+' },
  { label: 'Clinical Departments', value: '6' },
  { label: 'Partner Clinics in Dhaka', value: '5' },
  { label: 'Transparent BDT Pricing', value: '100%' },
] as const;

const PILLARS = [
  {
    title: 'Our Vision',
    icon: Target,
    description:
      'A Bangladesh where every patient — from Gulshan to Gaibandha — can reach a trusted, verified specialist within minutes, in the language they speak and the currency they earn in.',
  },
  {
    title: 'Our Mission',
    icon: HeartHandshake,
    description:
      'To connect patients with BMDC-verified doctors through transparent BDT pricing, secure digital payments, and a booking experience designed around how Bangladeshi clinics actually run.',
  },
  {
    title: 'Our Promise',
    icon: ShieldCheck,
    description:
      'No unverified doctors, no hidden fees, no double-booked slots. Every consultation is backed by verifiable credentials and prescription records you can keep for life.',
  },
] as const;

const STANDARDS = [
  {
    title: 'BMDC Credential Checks',
    icon: BadgeCheck,
    description:
      'Every specialist’s Bangladesh Medical & Dental Council registration number is recorded on their profile and printed on every payment receipt.',
  },
  {
    title: 'Admin License Review',
    icon: LockKeyhole,
    description:
      'Doctors submit their license document for manual review by our admin team. Unverified operators cannot publish slots or appear in search results.',
  },
  {
    title: 'Transparent BDT Pricing',
    icon: Scale,
    description:
      'Consultation fees are listed in Bangladeshi Taka before you book. There are no surprise charges, conversion markups, or hidden service fees.',
  },
  {
    title: 'Secure Stripe Payments',
    icon: ShieldCheck,
    description:
      'Checkout is hosted by Stripe and webhooks are signature-verified. Your card details never touch Darul Shifa servers, and slots are confirmed only after payment.',
  },
  {
    title: 'Verified-Only Reviews',
    icon: MessageSquareText,
    description:
      'Only patients with a completed, paid consultation can leave a review — so star ratings reflect real clinical visits, not anonymous feedback.',
  },
  {
    title: 'Records You Keep',
    icon: BookOpen,
    description:
      'Prescriptions, consultation notes, and itemised invoices live in your dashboard and can be downloaded as PDFs whenever you need them.',
  },
] as const;

const ADVISORY_BOARD = [
  {
    name: 'Prof. Dr. Ferdousi Begum',
    department: 'Cardiology',
    credentials: 'MBBS, FCPS (Cardiology), FACC',
    affiliation: 'Professor of Cardiology (retd.), Dhaka Medical College',
  },
  {
    name: 'Dr. Nazmul Haque',
    department: 'Neurology',
    credentials: 'MBBS, FCPS (Neurology), MRCP (UK)',
    affiliation: 'Consultant Neurologist, Apollo Hospital Dhaka',
  },
  {
    name: 'Dr. Sharmin Sultana',
    department: 'Pediatrics',
    credentials: 'MBBS, FCPS (Pediatrics)',
    affiliation: 'Senior Consultant Paediatrician, Dhaka Shishu Hospital',
  },
  {
    name: 'Dr. Ashiqur Rahman',
    department: 'Orthopedics',
    credentials: 'MBBS, MS (Orthopedics), FACS',
    affiliation: 'Consultant Orthopaedic Surgeon, Square Hospital',
  },
  {
    name: 'Dr. Farzana Kabir',
    department: 'Dermatology',
    credentials: 'MBBS, DDV, MCPS',
    affiliation: 'Consultant Dermatologist, United Hospital',
  },
  {
    name: 'Dr. Golam Mostafa',
    department: 'General Medicine',
    credentials: 'MBBS, FCPS (Medicine), MD',
    affiliation: 'Consultant Internal Medicine Specialist, Labaid Specialized Hospital',
  },
] as const;

export default function AboutPage() {
  return (
    <main className="bg-background">
      <section className="border-b border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Globe className="size-3.5 text-primary" aria-hidden="true" />
            About Darul Shifa
          </Badge>
          <h1 className="max-w-4xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Compassionate, verified healthcare for every Bangladeshi
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Darul Shifa Doctor Portal brings BMDC-verified specialists, Dhaka partner clinics, and
            secure BDT payments into one calm, reliable booking experience — built for patients
            and for the doctors who care for them.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/doctors">
                Find a Doctor
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/how-it-works">See How It Works</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-b border-border/70">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-4 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-border/70 bg-card px-4 py-5 text-center shadow-xs"
            >
              <p className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-stretch gap-5 lg:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="flex h-full flex-col">
                <CardHeader className="space-y-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-lg font-bold text-foreground">
                    {pillar.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pillar.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="border-y border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="mb-8 max-w-2xl">
            <Badge variant="secondary" className="mb-2.5 gap-1.5">
              <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
              Clinical Standards
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              How we protect patients at every step
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Trust in healthcare is earned through verification, transparency, and record-keeping.
              These six standards are built into the platform — not bolted on.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STANDARDS.map((standard) => {
              const Icon = standard.icon;
              return (
                <Card key={standard.title} className="flex h-full flex-col">
                  <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="pt-1.5 text-base font-bold text-foreground">
                      {standard.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {standard.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 max-w-2xl">
          <Badge variant="secondary" className="mb-2.5 gap-1.5">
            <Users className="size-3.5 text-primary" aria-hidden="true" />
            Clinical Advisory Board
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Guided by senior consultants from Dhaka
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Our advisory board brings together experienced specialists from leading Dhaka hospitals
            to guide patient-safety standards, clinical governance, and care pathways for
            Bangladeshi patients.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ADVISORY_BOARD.map((member) => (
            <Card key={member.name} className="flex h-full flex-col">
              <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary">
                  {initialsFor(member.name.replace(/^(Prof\.|Dr\.)\s*/i, ''))}
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-base font-bold text-foreground">
                    {member.name}
                  </CardTitle>
                  <CardDescription className="mt-1">{member.credentials}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-2">
                <Badge variant="secondary" className="w-fit">
                  {member.department}
                </Badge>
                <p className="flex items-start gap-1.5 text-sm leading-relaxed text-muted-foreground">
                  <Building2
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{member.affiliation}</span>
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-border/70 bg-muted/30 p-4">
          <Award className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Clinical governance: </span>
            Advisory members review our safety standards and escalation guidance. They do not
            provide medical care through the portal — all consultations are delivered by the
            BMDC-verified specialists listed in our directory.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-primary/20 shadow-soft">
          <CardContent className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
                <HeartHandshake className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Care you can verify — care you can reach
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Browse BMDC-verified specialists in Dhaka, book an In-Person or Online
                  consultation, and pay securely in Bangladeshi Taka.
                </p>
              </div>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Button asChild>
                <Link href="/doctors">
                  Find a Doctor
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
