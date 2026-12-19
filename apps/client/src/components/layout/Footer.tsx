'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUp,
  Globe,
  HeartPulse,
  Mail,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';

const EXPLORE_LINKS = [
  { label: 'Find Specialists', href: '/doctors' },
  { label: 'Clinics & Departments', href: '/clinics' },
  { label: 'How It Works', href: '/how-it-works' },
  { label: 'AI Health Assistant', href: '/ai-assistant' },
] as const;

const PORTAL_LINKS = [
  { label: 'About Darul Shifa', href: '/about' },
  { label: 'Contact & Support', href: '/contact' },
  { label: 'Sign In', href: '/login' },
  { label: 'Create Account', href: '/register' },
] as const;

/** Developer contact details shown in the footer connect strip. */
const DEVELOPER = {
  name: 'Forhad Hussain',
  email: 'sumon639424@gmail.com',
  phoneDisplay: '+880 1722-205887',
  phoneHref: 'tel:+8801722205887',
  linkedin: 'https://www.linkedin.com/in/md-forhad-hussain-489b3b435',
  portfolio: 'https://forhadportfolio-nx4i.vercel.app/',
  facebook: 'https://www.facebook.com/profile.php?id=61596969606600',
  github: 'https://github.com/forhadcodes',
} as const;

const SOCIAL_BUTTON_CLASS =
  'inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

const CONTACT_PILL_CLASS =
  'inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

function XSocialLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

interface BrandLogoProps {
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}

function LinkedInLogo({ className = 'size-3.5 shrink-0' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

function FacebookLogo({ className = 'size-3.5 shrink-0' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function GitHubLogo({ className = 'size-4 shrink-0' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const CONTACT_LINKS = [
  {
    label: DEVELOPER.email,
    href: `mailto:${DEVELOPER.email}`,
    title: `Email ${DEVELOPER.name} on Gmail`,
    external: false,
    icon: Mail,
  },
  {
    label: DEVELOPER.phoneDisplay,
    href: DEVELOPER.phoneHref,
    title: `Call ${DEVELOPER.name}`,
    external: false,
    icon: PhoneCall,
  },
  {
    label: 'LinkedIn',
    href: DEVELOPER.linkedin,
    title: `${DEVELOPER.name} on LinkedIn`,
    external: true,
    icon: LinkedInLogo,
  },
  {
    label: 'Portfolio',
    href: DEVELOPER.portfolio,
    title: `${DEVELOPER.name} portfolio`,
    external: true,
    icon: Globe,
  },
  {
    label: 'Facebook',
    href: DEVELOPER.facebook,
    title: `${DEVELOPER.name} on Facebook`,
    external: true,
    icon: FacebookLogo,
  },
  {
    label: 'GitHub',
    href: DEVELOPER.github,
    title: `${DEVELOPER.name} on GitHub`,
    external: true,
    icon: GitHubLogo,
  },
] as const;

export function Footer() {
  const pathname = usePathname();
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/login/') ||
    pathname.startsWith('/register/');

  if (isAuthPage) {
    return null;
  }

  return (
    <footer
      aria-label="Site footer"
      className="border-t border-border/80 bg-card/75 text-card-foreground backdrop-blur-sm"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="relative flex size-11 shrink-0 items-center justify-center">
                <Image
                  src="/images/Logo.jpg"
                  alt="Darul Shifa Doctor Portal logo"
                  width={44}
                  height={44}
                  className="size-11 rounded-xl object-cover shadow-soft ring-1 ring-primary/15"
                />
                <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                  <HeartPulse className="size-3" aria-hidden="true" />
                </span>
              </span>
              <span>
                <span className="block text-base font-bold tracking-tight text-foreground">
                  Darul Shifa
                </span>
                <span className="block text-xs font-medium text-muted-foreground">
                  Doctor Portal · Bangladesh Healthcare
                </span>
              </span>
            </Link>

            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Connecting patients across Bangladesh with BMDC-verified specialists for
              transparent in-person clinic visits and secure online consultations.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Darul Shifa on X"
                className={SOCIAL_BUTTON_CLASS}
              >
                <XSocialLogo />
              </a>
              <a
                href={DEVELOPER.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${DEVELOPER.name} on GitHub`}
                className={SOCIAL_BUTTON_CLASS}
              >
                <GitHubLogo />
              </a>
              <a
                href={`mailto:${DEVELOPER.email}`}
                aria-label={`Email ${DEVELOPER.name}`}
                className={SOCIAL_BUTTON_CLASS}
              >
                <Mail className="size-4" aria-hidden="true" />
              </a>
              <Link
                href="/doctors"
                aria-label="Browse verified specialists"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                <Stethoscope className="size-3.5" aria-hidden="true" />
                BMDC Verified Directory
              </Link>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Care &amp; Explore
            </h2>
            <ul className="space-y-2.5 text-sm">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Portal
            </h2>
            <ul className="space-y-2.5 text-sm">
              {PORTAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Dhaka Care Desk
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Dhanmondi &amp; Banani Partner Clinics, Dhaka 1205</span>
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Patient Helpline: +880 9612-000999</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>support@darulshifa.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Connect with the Developer
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Built and maintained by {DEVELOPER.name}. Reach out by email or phone, or connect on
              LinkedIn, Facebook and GitHub.
            </p>
          </div>
          <ul
            aria-label={`${DEVELOPER.name} contact links`}
            className="flex flex-wrap items-center gap-2"
          >
            {CONTACT_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    title={link.title}
                    aria-label={link.title}
                    {...(link.external
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                    className={CONTACT_PILL_CLASS}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-10 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Medical Safety Disclaimer:</span>{' '}
              Darul Shifa facilitates appointment scheduling and verified specialist
              consultations. AI triage responses provide general navigation only and do not
              constitute a medical diagnosis. In case of chest pain, breathing distress, or any
              life-threatening emergency in Bangladesh, call <span className="font-semibold text-foreground">999</span>{' '}
              or visit the nearest hospital emergency department immediately.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:flex-wrap">
          <p>
            &copy; {new Date().getFullYear()} Darul Shifa Doctor Portal. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5">
            <HeartPulse className="size-3.5 text-accent" aria-hidden="true" />
            Compassionate specialist care across Bangladesh
          </p>
          <Link
            href="/"
            onClick={(event) => {
              if (pathname === '/') {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            aria-label="Jump to home page"
            className="group inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Jump to Home Page
            <ArrowUp
              className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </footer>
  );
}
