'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  HeartPulse,
  ImageIcon,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/useToast';
import { authClient } from '@/lib/auth-client';
import {
  AuthHydrationScreen,
  readNextParam,
  resolvePostAuthPath,
  useAuth,
} from '@/components/auth/AuthProvider';

type SignupRole = 'user' | 'operator';

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  imageUrl?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseHttpUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function friendlyRegisterError(message: string | undefined): string {
  const text = message?.trim() ?? '';
  if (!text) {
    return 'We could not create your account right now. Please check your details and try again.';
  }
  if (/already exists|user.*exists|email.*in use/i.test(text)) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (/password/i.test(text)) {
    return text;
  }
  return text;
}

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();
  const { user, isPending, refresh } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<SignupRole>('user');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

  useEffect(() => {
    if (isPending || !user) return;
    const target = resolvePostAuthPath(readNextParam(), user.role);
    setRedirectTarget(target);
    router.replace(target);
  }, [isPending, user, router]);

  const passwordChecks = [
    {
      label: 'At least 6 characters',
      ok: password.length >= 6 && password.length <= 128,
    },
    { label: 'One uppercase letter (A–Z)', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter (a–z)', ok: /[a-z]/.test(password) },
  ];
  const passwordPasses = passwordChecks.every((check) => check.ok);

  const parsedImage = parseHttpUrl(imageUrl);
  const imagePreview = parsedImage && parsedImage !== failedImageUrl ? parsedImage : null;
  const initials = getInitials(name);

  function validate(): RegisterFieldErrors {
    const nextErrors: RegisterFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter your full name (at least 2 characters).';
    } else if (trimmedName.length > 80) {
      nextErrors.name = 'Name must be 80 characters or fewer.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address, e.g. name@example.com.';
    }

    if (!password) {
      nextErrors.password = 'Create a password to secure your account.';
    } else if (password.length > 128) {
      nextErrors.password = 'Password must be 128 characters or fewer.';
    } else if (!passwordPasses) {
      nextErrors.password =
        'Password must be at least 6 characters and include an uppercase and a lowercase letter.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Re-enter your password to confirm it.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match. Please re-enter them.';
    }

    if (imageUrl.trim() && !parsedImage) {
      nextErrors.imageUrl = 'Enter a valid image URL starting with http:// or https://.';
    }

    return nextErrors;
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate();
    setFieldErrors(nextErrors);

    const firstError = Object.values(nextErrors).find(Boolean);
    if (firstError) {
      setFormError(null);
      toast.error('Please check your details', { description: firstError });
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const { data, error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        image: parsedImage ?? undefined,
        role,
      });

      if (error) {
        const message = friendlyRegisterError(error.message);
        setFormError(message);
        toast.error('Registration failed', { description: message });
        setSubmitting(false);
        return;
      }

      const createdRole: SignupRole =
        data?.user?.role === 'operator' ? 'operator' : role;
      const target = resolvePostAuthPath(readNextParam(), createdRole);
      setRedirectTarget(target);

      toast.success(
        createdRole === 'operator' ? 'Clinic account created' : 'Welcome to Darul Shifa',
        {
          description:
            createdRole === 'operator'
              ? 'Your profile is pending admin verification. Opening your dashboard…'
              : 'Your patient account is ready. Opening your dashboard…',
        },
      );

      await refresh().catch(() => undefined);
      router.replace(target);
    } catch {
      const message =
        'Unable to reach the registration service. Please check your connection and try again.';
      setFormError(message);
      toast.error('Registration failed', { description: message });
      setSubmitting(false);
    }
  }

  if (isPending) {
    return <AuthHydrationScreen label="Checking your session…" />;
  }

  if (user || redirectTarget) {
    return <AuthHydrationScreen label="Taking you to your dashboard…" />;
  }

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
              Your health journey starts here.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-pretty text-primary-foreground/80">
              Join thousands of patients and specialist doctors using one trusted portal for
              consultations, prescriptions and follow-up care across Bangladesh.
            </p>

            <ul className="mt-8 grid gap-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <UserRound className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">For patients</span>
                  <span className="block text-primary-foreground/70">
                    Register in a minute, then book verified specialists in Dhaka or online.
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <Stethoscope className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">For doctors &amp; clinics</span>
                  <span className="block text-primary-foreground/70">
                    Publish your BMDC registration and clinic details for admin verification.
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
                  <ShieldCheck className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">Safe &amp; transparent</span>
                  <span className="block text-primary-foreground/70">
                    Clear BDT consultation fees and secure Stripe payment receipts for every
                    visit.
                  </span>
                </span>
              </li>
            </ul>
          </div>

          <p className="relative mt-10 text-xs text-primary-foreground/65">
            Darul Shifa Doctor Portal — compassionate, clinical, Bangladesh-focused.
          </p>
        </motion.aside>

        {/* Registration form */}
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
                Create your account
              </CardTitle>
              <CardDescription>
                Register as a patient or a doctor/clinic to get started with Darul Shifa.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleRegister} noValidate className="grid gap-4">
                {formError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                  >
                    {formError}
                  </div>
                ) : null}

                <div className="grid gap-1.5">
                  <label htmlFor="register-name" className="text-sm font-medium">
                    Full name
                  </label>
                  <div className="relative">
                    <UserRound
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="register-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Nusrat Jahan"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                      disabled={submitting}
                      className="h-10 pl-9"
                    />
                  </div>
                  {fieldErrors.name ? (
                    <p id="register-name-error" role="alert" className="text-xs text-destructive">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="register-email" className="text-sm font-medium">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="register-email"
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
                      aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                      disabled={submitting}
                      className="h-10 pl-9"
                    />
                  </div>
                  {fieldErrors.email ? (
                    <p id="register-email-error" role="alert" className="text-xs text-destructive">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="register-role" className="text-sm font-medium">
                    I am registering as
                  </label>
                  <Select
                    value={role}
                    onValueChange={(value) => setRole(value === 'operator' ? 'operator' : 'user')}
                    disabled={submitting}
                  >
                    <SelectTrigger id="register-role" className="h-10 w-full">
                      <SelectValue placeholder="Select your role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Patient — book consultations</SelectItem>
                      <SelectItem value="operator">Doctor / Clinic — offer consultations</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {role === 'operator'
                      ? 'Doctor and clinic accounts are reviewed by our admin team before slots go live.'
                      : 'Book in-person or online consultations with BMDC-verified specialists.'}
                  </p>
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="register-password" className="text-sm font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="register-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby="register-password-rules"
                      disabled={submitting}
                      className="h-10 pr-11 pl-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                      title={showPassword ? 'Hide passwords' : 'Show passwords'}
                      className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
                      disabled={submitting}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>

                  <ul
                    id="register-password-rules"
                    aria-label="Password requirements"
                    className="mt-0.5 grid gap-1 text-xs"
                  >
                    {passwordChecks.map((check) => (
                      <li
                        key={check.label}
                        className={
                          check.ok
                            ? 'flex items-center gap-1.5 text-primary'
                            : 'flex items-center gap-1.5 text-muted-foreground'
                        }
                      >
                        {check.ok ? (
                          <CheckCircle2 className="size-3.5 shrink-0" />
                        ) : (
                          <Circle className="size-3.5 shrink-0" />
                        )}
                        {check.label}
                      </li>
                    ))}
                  </ul>
                  {fieldErrors.password ? (
                    <p
                      id="register-password-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.password}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="register-confirm-password" className="text-sm font-medium">
                    Confirm password
                  </label>
                  <div className="relative">
                    <ShieldCheck
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="register-confirm-password"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      aria-describedby={
                        fieldErrors.confirmPassword ? 'register-confirm-error' : undefined
                      }
                      disabled={submitting}
                      className="h-10 pl-9"
                    />
                  </div>
                  {fieldErrors.confirmPassword ? (
                    <p
                      id="register-confirm-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.confirmPassword}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="register-image" className="text-sm font-medium">
                    Profile image URL{' '}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <div className="flex items-start gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground">
                      {imagePreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imagePreview}
                          alt="Profile preview"
                          className="size-full object-cover"
                          onError={() => setFailedImageUrl(imagePreview)}
                        />
                      ) : initials ? (
                        initials
                      ) : (
                        <UserRound className="size-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="grid flex-1 gap-1.5">
                      <div className="relative">
                        <ImageIcon
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                          id="register-image"
                          name="image"
                          type="url"
                          inputMode="url"
                          autoComplete="photo"
                          placeholder="https://example.com/photo.jpg"
                          value={imageUrl}
                          onChange={(event) => {
                            setImageUrl(event.target.value);
                            if (fieldErrors.imageUrl) {
                              setFieldErrors((prev) => ({ ...prev, imageUrl: undefined }));
                            }
                          }}
                          aria-invalid={Boolean(fieldErrors.imageUrl)}
                          aria-describedby={
                            fieldErrors.imageUrl ? 'register-image-error' : 'register-image-hint'
                          }
                          disabled={submitting}
                          className="h-10 pl-9"
                        />
                      </div>
                      {fieldErrors.imageUrl ? (
                        <p
                          id="register-image-error"
                          role="alert"
                          className="text-xs text-destructive"
                        >
                          {fieldErrors.imageUrl}
                        </p>
                      ) : (
                        <p id="register-image-hint" className="text-xs text-muted-foreground">
                          Paste a link to a professional photo (http or https).
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <Button type="submit" size="lg" className="mt-1 w-full" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  {submitting
                    ? 'Creating your account…'
                    : role === 'operator'
                      ? 'Create doctor account'
                      : 'Create patient account'}
                </Button>
              </form>
            </CardContent>

            <CardFooter className="flex-col gap-2 border-t border-border/70 pt-5 text-sm">
              <p className="text-center text-muted-foreground">
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-medium text-primary underline-offset-4 transition-colors hover:underline"
                >
                  Sign in
                </Link>
              </p>
              <p className="text-center text-xs text-muted-foreground">
                By registering you agree to receive appointment updates from Darul Shifa.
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
