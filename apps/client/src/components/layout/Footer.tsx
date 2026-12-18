'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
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
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                <XSocialLogo />
              </a>
              <a
                href="mailto:support@darulshifa.com"
                aria-label="Email Darul Shifa Support"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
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

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} Darul Shifa Doctor Portal. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5">
            <HeartPulse className="size-3.5 text-accent" aria-hidden="true" />
            Compassionate specialist care across Bangladesh
          </p>
        </div>
      </div>
    </footer>
  );
}
