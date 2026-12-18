'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/useToast';
import { authClient } from '@/lib/auth-client';
import {
  AuthHydrationScreen,
  readNextParam,
  resolvePostAuthPath,
  safeNextPath,
  useAuth,
} from '@/components/auth/AuthProvider';

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46c-.28 1.5-1.13 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3.01c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11C3.25 21.3 7.35 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.27A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.27V6.62H1.28A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.35 0 3.25 2.7 1.28 6.62l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const { user, isPending, refresh } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

  // Already signed in (or session just established): redirect by role.
  useEffect(() => {
    if (isPending || !user) return;
    const target = resolvePostAuthPath(readNextParam(), user.role);
    setRedirectTarget(target);
    router.replace(target);
  }, [isPending, user, router]);

  async function handleEmailLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || googleSubmitting) return;

    const nextErrors: LoginFieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Enter the email address linked to your account.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address, e.g. name@example.com.';
    }

    if (!password) {
      nextErrors.password = 'Enter your password to continue.';
    }

    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      setFormError(null);
      toast.error('Please check your details', {
        description: nextErrors.email ?? nextErrors.password,
      });
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const { data, error } = await authClient.signIn.email({
        email: trimmedEmail.toLowerCase(),
        password,
      });

      if (error) {
        const message =
          error.message?.trim() ||
          'We could not sign you in. Please check your email and password and try again.';
        setFormError(message);
        toast.error('Sign-in failed', { description: message });
        setSubmitting(false);
        return;
      }

      const role = data?.user?.role ?? 'user';
      const target = resolvePostAuthPath(readNextParam(), role);
      setRedirectTarget(target);
      toast.success('Welcome back', {
        description: 'Your session is ready. Opening your dashboard…',
      });

      await refresh().catch(() => undefined);
      router.replace(target);
    } catch {
      const message =
        'Unable to reach the sign-in service. Please check your connection and try again.';
      setFormError(message);
      toast.error('Sign-in failed', { description: message });
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    if (submitting || googleSubmitting) return;
    setGoogleSubmitting(true);
    setFormError(null);

    try {
      const callbackURL = safeNextPath(readNextParam(), '/dashboard');
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL,
      });

      if (error) {
        const message =
          error.message?.trim() ||
          'Google sign-in is not available right now. Please use your email and password.';
        setFormError(message);
        toast.error('Google sign-in unavailable', { description: message });
        setGoogleSubmitting(false);
      }
    } catch {
      const message =
        'Unable to start Google sign-in. Please check your connection and try again.';
      setFormError(message);
      toast.error('Google sign-in unavailable', { description: message });
      setGoogleSubmitting(false);
    }
  }

  if (isPending) {
    return <AuthHydrationScreen label="Checking your session…" />;
  }

  if (user || redirectTarget) {
    return <AuthHydrationScreen label="Taking you to your dashboard…" />;
  }

  const busy = submitting || googleSubmitting;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-brand-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-brand-maroon/15 blur-3xl"
      />

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-stretch gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:py-10">
        {/* Brand story panel */}
        <motion.aside
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#7a1515] to-[#3d0c0c] p-9 text-primary-foreground shadow-soft lg:flex lg:flex-col lg:justify-between"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-brand-coral/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-white/10 blur-3xl"
          />

          <div className="relative">
            <Link
              href="/"
              className="inline-flex items-center gap-3 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-white/50"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <HeartPulse className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold tracking-tight">Darul Shifa</span>
                <span className="block text-xs text-primary-foreground/75">Doctor Portal</span>
              </span>
            </Link>

            <h1 className="mt-12 max-w-md text-3xl font-bold tracking-tight text-balance xl:text-4xl">
              Compassionate care, just a sign-in away.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-pretty text-primary-foreground/80">
              Connect with verified doctors across Bangladesh — in person at leading Dhaka
              clinics or online from the comfort of home.
            </p>

            <ul className="mt-8 grid gap-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <ShieldCheck className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">BMDC-verified specialists</span>
                  <span className="block text-primary-foreground/70">
                    Every consultant is reviewed by our clinical governance team.
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <Video className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">In-person &amp; online visits</span>
                  <span className="block text-primary-foreground/70">
                    Choose a chamber visit or a secure video consultation.
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <Stethoscope className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">One portal for your care</span>
                  <span className="block text-primary-foreground/70">
                    Appointments, prescriptions, reports and Stripe receipts in one place.
                  </span>
                </span>
              </li>
            </ul>
          </div>

          <p className="relative mt-10 text-xs text-primary-foreground/65">
            Serving patients in Dhaka, Chattogram, Sylhet, Rajshahi and beyond.
          </p>
        </motion.aside>

        {/* Login form */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut', delay: 0.05 }}
          className="flex flex-col justify-center"
        >
          <div className="mx-auto mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
                <HeartPulse className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold tracking-tight">Darul Shifa</span>
                <span className="block text-xs text-muted-foreground">Doctor Portal</span>
              </span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Home
            </Link>
          </div>

          <Card className="mx-auto w-full max-w-md gap-5 border-border/80 bg-card/95 py-7 shadow-soft backdrop-blur">
            <CardHeader className="gap-1.5">
              <CardTitle className="text-2xl font-semibold tracking-tight">
                Welcome back
              </CardTitle>
              <CardDescription>
                Sign in to book appointments, view prescriptions and manage your care.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-5">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleGoogleLogin}
                disabled={busy}
              >
                {googleSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                {googleSubmitting ? 'Opening Google…' : 'Continue with Google'}
              </Button>

              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  or sign in with email
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={handleEmailLogin} noValidate className="grid gap-4">
                {formError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                  >
                    {formError}
                  </div>
                ) : null}

                <div className="grid gap-1.5">
                  <label htmlFor="login-email" className="text-sm font-medium">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                      disabled={busy}
                      className="h-10 pl-9"
                    />
                  </div>
                  {fieldErrors.email ? (
                    <p id="login-email-error" role="alert" className="text-xs text-destructive">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="login-password" className="text-sm font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                      disabled={busy}
                      className="h-10 pr-11 pl-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
                      disabled={busy}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password ? (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.password}
                    </p>
                  ) : null}
                </div>

                <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy}>
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LockKeyhole className="size-4" />
                  )}
                  {submitting ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            </CardContent>

            <CardFooter className="flex-col gap-3 border-t border-border/70 pt-5 text-sm">
              <p className="text-center text-muted-foreground">
                New to Darul Shifa?{' '}
                <Link
                  href="/register"
                  className="font-medium text-primary underline-offset-4 transition-colors hover:underline"
                >
                  Create an account
                </Link>
              </p>
              <p className="flex items-center gap-1.5 text-center text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                Protected by Better Auth — your session stays secure on refresh.
              </p>
            </CardFooter>
          </Card>

          <p className="mx-auto mt-5 flex w-full max-w-md items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to Darul Shifa home
            </Link>
          </p>
        </motion.section>
      </div>
    </main>
  );
}
