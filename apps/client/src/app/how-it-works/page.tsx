'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  CircleQuestionMark,
  CreditCard,
  FileText,
  FileUp,
  HeartHandshake,
  Hospital,
  SearchCheck,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Video,
  type LucideIcon,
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
import { cn } from '@/lib/utils';

type GuideAudience = 'patient' | 'specialist';

interface GuideStep {
  step: string;
  title: string;
  icon: LucideIcon;
  points: string[];
}

const PATIENT_STEPS: GuideStep[] = [
  {
    step: '01',
    title: 'Find Your Specialist',
    icon: SearchCheck,
    points: [
      'Filter BMDC-verified doctors by department, Dhaka clinic, and BDT fee range.',
      'Compare patient ratings and read reviews from completed visits only.',
      'Save doctors to your wishlist to book again later.',
    ],
  },
  {
    step: '02',
    title: 'Reserve Your Slot',
    icon: CalendarClock,
    points: [
      'Choose an In-Person clinic visit or an Online video consultation.',
      'Your chosen slot is held for 10 minutes while you pay.',
      'Double-booking is blocked, so no two patients can claim the same time.',
    ],
  },
  {
    step: '03',
    title: 'Pay Securely in BDT',
    icon: CreditCard,
    points: [
      'Complete Stripe Checkout in Bangladeshi Taka — no hidden charges.',
      'Every receipt includes your doctor’s BMDC registration number.',
      'Your appointment is confirmed the moment payment succeeds.',
    ],
  },
  {
    step: '04',
    title: 'Consult & Keep Records',
    icon: FileText,
    points: [
      'Attend at the partner clinic or join your online consultation on time.',
      'Your doctor adds the prescription and consultation notes to your visit.',
      'Download PDF invoices, review completed visits, and rebook in a tap.',
    ],
  },
];

const SPECIALIST_STEPS: GuideStep[] = [
  {
    step: '01',
    title: 'Register as a Specialist',
    icon: UserPlus,
    points: [
      'Create a Doctor / Clinic (operator) account with your professional details.',
      'Add your department, specialty tags, and BDT consultation fee.',
      'List your clinic or hospital affiliation for patients in Dhaka.',
    ],
  },
  {
    step: '02',
    title: 'Upload BMDC Credentials',
    icon: FileUp,
    points: [
      'Enter your BMDC registration number exactly as issued.',
      'Attach your license document for administrative review.',
      'Your public profile stays hidden until verification is complete.',
    ],
  },
  {
    step: '03',
    title: 'Get Admin Verified',
    icon: BadgeCheck,
    points: [
      'Our admin team reviews your license and registration details.',
      'The BMDC Verified badge appears on your public profile once approved.',
      'Verification unlocks publishing consultation slots to patients.',
    ],
  },
  {
    step: '04',
    title: 'Publish Slots & Run Your Chamber',
    icon: CalendarPlus,
    points: [
      'Create In-Person or Online slots with date, time, and fee.',
      'The overlap guard blocks conflicting slots automatically.',
      'Confirm visits, mark Present / No-Show, and add prescriptions and notes.',
      'Track revenue, monthly patient volume, and your average rating.',
    ],
  },
];

interface ModeOption {
  id: 'online' | 'in-person';
  title: string;
  tagline: string;
  icon: LucideIcon;
  bestFor: string[];
  whatYouNeed: string[];
  afterVisit: string;
  ctaLabel: string;
  ctaHref: string;
}

const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'online',
    title: 'Online Consultation',
    tagline: 'Telehealth from anywhere in Bangladesh',
    icon: Video,
    bestFor: [
      'Follow-up visits and medicine adjustments',
      'Prescription refills for stable, long-term conditions',
      'Mild fever, cold, skin or stomach concerns with no red flags',
      'Patients outside Dhaka who cannot travel to a clinic',
    ],
    whatYouNeed: [
      'A smartphone, tablet, or laptop with a stable internet connection',
      'A quiet, private space for the consultation',
      'Your previous prescriptions or test reports, if any',
    ],
    afterVisit:
      'Your doctor records the prescription and consultation notes in your dashboard so you can download them anytime.',
    ctaLabel: 'Find a Doctor for Online Visit',
    ctaHref: '/doctors',
  },
  {
    id: 'in-person',
    title: 'In-Person Consultation',
    tagline: 'Visit a partner clinic or hospital in Dhaka',
    icon: Hospital,
    bestFor: [
      'First-time or complex symptoms that need physical examination',
      'Children, elderly patients, and pregnancy-related care',
      'Cases that may need lab tests, ECG, X-Ray, or imaging on site',
      'Patients who prefer face-to-face discussion',
    ],
    whatYouNeed: [
      'Your confirmed appointment slot and payment receipt (on your phone is fine)',
      'A valid photo ID and any previous medical records or medicines',
      'Arrival 10 minutes before your scheduled time at the clinic',
    ],
    afterVisit:
      'Your doctor adds the prescription and consultation notes after the visit, and you can download the PDF from your patient dashboard.',
    ctaLabel: 'View Partner Clinics',
    ctaHref: '/clinics',
  },
];

const FAQS = [
  {
    question: 'How do I know a doctor is genuine?',
    answer:
      'Every specialist listed on Darul Shifa is a verified operator reviewed by our admin team. Their BMDC registration number appears on their profile, and every payment receipt also carries the doctor’s BMDC number for your records.',
  },
  {
    question: 'How long is my slot held while I complete payment?',
    answer:
      'When you book a slot it is held for 10 minutes while you complete Stripe Checkout. If payment is not completed in time, the hold expires and the slot is automatically released for other patients.',
  },
  {
    question: 'What payment methods can I use?',
    answer:
      'Payments are processed securely by Stripe Checkout in Bangladeshi Taka (BDT). You can pay with major debit and credit cards supported by Stripe — your card details never touch the Darul Shifa servers.',
  },
  {
    question: 'Can I cancel an appointment?',
    answer:
      'Yes. Any appointment that is still Pending payment can be cancelled from your patient dashboard, and the slot is immediately released. Once a consultation is Confirmed, please contact our support team for help with changes.',
  },
  {
    question: 'What happens if I pay but the appointment is not confirmed?',
    answer:
      'Appointments are confirmed automatically as soon as Stripe reports a successful payment. If your dashboard still shows “Pending” after payment, refresh the page or open the receipt — the payment status is re-verified against Stripe. You can also reach support with your transaction ID.',
  },
  {
    question: 'When can I leave a review for my doctor?',
    answer:
      'Reviews are enabled only after a consultation is marked Completed and your appointment is paid. This keeps ratings trustworthy for every patient searching for a specialist.',
  },
  {
    question: 'How do doctors join Darul Shifa?',
    answer:
      'Doctors and clinics register as a Doctor / Clinic (operator) account, complete their profile with BMDC registration number and license document, and wait for admin verification. Once approved, they can publish In-Person and Online slots from the operator dashboard.',
  },
  {
    question: 'Who can see my prescriptions and consultation notes?',
    answer:
      'Prescriptions and consultation notes are linked to your patient account and your treating doctor. You access them from your patient dashboard after your visit and can download them for your own records.',
  },
];

function StepCard({ item }: { item: GuideStep }) {
  const Icon = item.icon;
  return (
    <Card className="flex h-full flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold tracking-widest text-primary/70">
            STEP {item.step}
          </span>
        </div>
        <CardTitle className="text-base font-bold text-foreground">{item.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          {item.points.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ModeCard({ option }: { option: ModeOption }) {
  const Icon = option.icon;
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <CardTitle className="text-lg font-bold text-foreground">{option.title}</CardTitle>
          <CardDescription className="mt-1">{option.tagline}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Best for
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            {option.bestFor.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
            What you need
          </p>
          <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            {option.whatYouNeed.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto rounded-lg border border-border/70 bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">After your visit: </span>
          {option.afterVisit}
        </div>
      </CardContent>

      <CardFooter className="mt-auto border-t border-border/60 pt-4">
        <Button asChild variant="outline" className="w-full">
          <Link href={option.ctaHref}>
            {option.ctaLabel}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function HowItWorksPage() {
  const [audience, setAudience] = useState<GuideAudience>('patient');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const steps = audience === 'patient' ? PATIENT_STEPS : SPECIALIST_STEPS;

  return (
    <main className="bg-background">
      <section className="border-b border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <HeartHandshake className="size-3.5 text-primary" aria-hidden="true" />
            Patient &amp; Specialist Guide
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            How Darul Shifa Works
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            From finding a BMDC-verified specialist to paying in BDT, attending your consultation,
            and downloading your prescription — here is the complete journey for patients and
            doctors on Darul Shifa.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/doctors">
                Find a Doctor
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/ai-assistant">Check Symptoms with AI</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="mb-2.5">
              Step-by-Step Guides
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Choose Your Path
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              The same platform serves patients booking care and doctors running their chambers.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Guide audience"
            className="inline-flex w-fit rounded-lg border border-border bg-muted/40 p-1"
          >
            <button
              type="button"
              role="tab"
              id="guide-tab-patient"
              aria-selected={audience === 'patient'}
              aria-controls="guide-panel"
              onClick={() => setAudience('patient')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                audience === 'patient'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Stethoscope className="size-4" aria-hidden="true" />
              For Patients
            </button>
            <button
              type="button"
              role="tab"
              id="guide-tab-specialist"
              aria-selected={audience === 'specialist'}
              aria-controls="guide-panel"
              onClick={() => setAudience('specialist')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                audience === 'specialist'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <BadgeCheck className="size-4" aria-hidden="true" />
              For Doctors &amp; Clinics
            </button>
          </div>
        </div>

        <div
          id="guide-panel"
          role="tabpanel"
          aria-labelledby={`guide-tab-${audience}`}
        >
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {steps.map((item) => (
              <StepCard key={`${audience}-${item.step}`} item={item} />
            ))}
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 p-4 sm:flex-row sm:items-center">
            {audience === 'patient' ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Ready to book? Browse verified specialists or sign in to see your appointments.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href="/doctors">Browse Doctors</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/patient">Patient Dashboard</Link>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Practising in Bangladesh? Apply as an operator and get your chamber discovered.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href="/register">Apply as a Specialist</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/operator">Operator Dashboard</Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="border-y border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="mb-7">
            <Badge variant="secondary" className="mb-2.5">
              Consultation Modes
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Telehealth vs In-Person
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Both consultation modes share the same secure booking, BDT payment, and digital
              prescription flow. Pick the one that fits your medical need.
            </p>
          </div>

          <div className="grid items-stretch gap-5 lg:grid-cols-2">
            {MODE_OPTIONS.map((option) => (
              <ModeCard key={option.id} option={option} />
            ))}
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-primary/15 bg-background p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Not sure which to choose? </span>
              If your symptoms are severe, sudden, or need a physical examination, book an
              In-Person visit. For urgent or life-threatening emergencies, go to the nearest
              hospital emergency department immediately instead of booking online.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="mb-7 text-center">
            <Badge variant="secondary" className="mb-2.5 gap-1.5">
              <CircleQuestionMark className="size-3.5 text-primary" aria-hidden="true" />
              Frequently Asked Questions
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Everything You Need to Know
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Still have a question? Our support team is one message away on the{' '}
              <Link href="/contact" className="font-medium text-primary hover:underline">
                contact page
              </Link>
              .
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, index) => {
              const open = openFaq === index;
              return (
                <div
                  key={faq.question}
                  className={cn(
                    'overflow-hidden rounded-xl border bg-card transition-colors',
                    open ? 'border-primary/35' : 'border-border',
                  )}
                >
                  <button
                    type="button"
                    id={`faq-button-${index}`}
                    aria-expanded={open}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpenFaq(open ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-5"
                  >
                    <span className="text-sm font-semibold text-foreground sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        'size-4 shrink-0 text-primary transition-transform duration-200',
                        open && 'rotate-180',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {open && (
                    <div
                      id={`faq-panel-${index}`}
                      role="region"
                      aria-labelledby={`faq-button-${index}`}
                      className="border-t border-border/60 px-4 py-4 text-sm leading-relaxed text-muted-foreground sm:px-5"
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-primary/20 shadow-soft">
          <CardContent className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
                <CalendarClock className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Ready for your next consultation?
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Compare BMDC-verified specialists across Dhaka, pick a slot that suits you, and
                  pay securely in Bangladeshi Taka.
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
                <Link href="/contact">Contact Support</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
