'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { AvailabilityPicker } from '@/components/doctors/AvailabilityPicker';
import { BookingDialog } from '@/components/doctors/BookingDialog';
import { ReviewsSection } from '@/components/doctors/ReviewsSection';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { formatSlotRange, initialsFor } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { DoctorProfile, DoctorSlot } from '@/types/doctor';

interface ProfileError {
  message: string;
  notFound: boolean;
}

function sortSlots(list: DoctorSlot[]): DoctorSlot[] {
  return list
    .slice()
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
    );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading doctor profile">
      <Skeleton className="h-4 w-48" />
      <Card>
        <CardContent className="flex flex-col gap-6 sm:flex-row">
          <Skeleton className="size-24 shrink-0 rounded-2xl sm:size-28" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-2/3 max-w-sm" />
            <Skeleton className="h-4 w-1/2 max-w-xs" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-md" />
              <Skeleton className="h-6 w-24 rounded-md" />
            </div>
            <Skeleton className="h-16 w-full max-w-2xl rounded-lg" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-40" />
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-36" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-20 w-[4.75rem] rounded-lg" />
                ))}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-16 w-full rounded-lg" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <Card className="h-fit">
          <CardHeader>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-32" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-10 w-full rounded-md" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-background/60 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <dd className="mt-0.5 text-sm font-semibold break-words text-foreground">{value}</dd>
      </div>
    </div>
  );
}

export function DoctorProfileView({ doctorId }: { doctorId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ProfileError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [refreshingSlots, setRefreshingSlots] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [togglingWishlist, setTogglingWishlist] = useState(false);

  const [bookingSlot, setBookingSlot] = useState<DoctorSlot | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  const profileHref = `/doctors/${doctorId}`;
  const loginHref = `/login?next=${encodeURIComponent(profileHref)}`;

  // Seed wishlist state from the hydrated Better Auth session.
  useEffect(() => {
    const raw = (user as { wishlist?: unknown } | null)?.wishlist;
    if (Array.isArray(raw)) {
      setWishlistIds(raw.map(String));
    } else if (!isAuthenticated) {
      setWishlistIds([]);
    }
  }, [user, isAuthenticated]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get<{ success: boolean; data: DoctorProfile }>(`/doctors/${doctorId}`, {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => {
        setDoctor(res.data);
        setSlots(sortSlots(res.data.upcomingSlots ?? []));
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
          setDoctor(null);
          setError({ message: 'This specialist could not be found.', notFound: true });
          return;
        }
        setError({
          message:
            err instanceof ApiError
              ? err.message
              : 'Unable to load this specialist profile right now.',
          notFound: false,
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [doctorId, reloadKey]);

  async function refreshSlots() {
    if (refreshingSlots) return;
    setRefreshingSlots(true);
    try {
      const res = await api.get<{
        success: boolean;
        data: Record<string, DoctorSlot[]>;
      }>(`/slots/doctor/${doctorId}`, { auth: false });
      setSlots(sortSlots(Object.values(res.data ?? {}).flat()));
    } catch (err) {
      toast.error('Could not refresh slots', {
        description:
          err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setRefreshingSlots(false);
    }
  }

  async function handleToggleWishlist() {
    if (!isAuthenticated) {
      toast.info('Sign in to save specialists', {
        description: 'Log in with your patient account to manage your wishlist.',
      });
      return;
    }

    setTogglingWishlist(true);
    try {
      const res = await api.patch<{
        success: boolean;
        wishlist?: string[];
        data?: { wishlist?: string[] };
      }>(`/wishlist/${doctorId}`);
      const nextList = res.wishlist ?? res.data?.wishlist ?? [];
      setWishlistIds(nextList);
      const saved = nextList.includes(doctorId);
      toast.success(saved ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error('Could not update wishlist', {
        description:
          err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setTogglingWishlist(false);
    }
  }

  function scrollToAvailability() {
    document.getElementById('availability')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  function handleSelectSlot(slot: DoctorSlot) {
    if (!isAuthenticated) {
      toast.info('Sign in to book an appointment', {
        description: 'Use your patient account to reserve a slot and pay securely.',
      });
      router.push(loginHref);
      return;
    }
    setBookingSlot(slot);
    setBookingOpen(true);
  }

  function handleSlotUnavailable() {
    setBookingSlot(null);
    void refreshSlots();
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <ProfileSkeleton />
      </main>
    );
  }

  if (error || !doctor) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="border-primary/20">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Stethoscope className="size-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-foreground">
                {error?.notFound ? 'Specialist not found' : 'Could not load profile'}
              </h1>
              <p className="text-sm text-muted-foreground">
                {error?.message ??
                  'The doctor you are looking for may have moved or is no longer listed.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/doctors">Browse all doctors</Link>
              </Button>
              {!error?.notFound && (
                <Button onClick={() => setReloadKey((key) => key + 1)}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Try again
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  const avatarUrl = doctor.avatar || doctor.image;
  const wishlisted = wishlistIds.includes(doctorId);
  const reviews = doctor.reviews ?? [];
  const availableModes = Array.from(new Set(slots.map((slot) => slot.mode)));
  const nextSlot = slots[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-primary">
          Home
        </Link>
        <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
        <Link href="/doctors" className="transition-colors hover:text-primary">
          Doctors
        </Link>
        <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate font-medium text-foreground">{doctor.name}</span>
      </nav>

      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/15 bg-primary/10 text-2xl font-bold text-primary sm:size-28">
            {avatarUrl ? (
              // Avatars may come from any OAuth, ImgBB, or Pravatar origin.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={doctor.name}
                className="size-full object-cover"
              />
            ) : (
              <span>{initialsFor(doctor.name)}</span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {doctor.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[doctor.department, doctor.clinicAffiliation].filter(Boolean).join(' · ') ||
                    'Specialist Consultation'}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={togglingWishlist}
                onClick={() => void handleToggleWishlist()}
                aria-pressed={wishlisted}
              >
                <Heart
                  className={cn('size-4', wishlisted && 'fill-primary text-primary')}
                  aria-hidden="true"
                />
                {wishlisted ? 'Saved' : 'Save'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {doctor.isVerified && (
                <Badge className="gap-1">
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  BMDC Verified
                </Badge>
              )}
              {doctor.department && <Badge variant="secondary">{doctor.department}</Badge>}
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Star className="size-3 fill-current" aria-hidden="true" />
                {doctor.rating.toFixed(1)}
                <span className="font-normal text-muted-foreground">
                  ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                {doctor.city || 'Dhaka'}
              </span>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {doctor.bio ||
                'BMDC-verified specialist offering in-person clinic visits and online telehealth consultations for patients across Bangladesh.'}
            </p>

            <dl className="grid gap-2.5 sm:grid-cols-3">
              <DetailRow
                icon={Award}
                label="BMDC Registration"
                value={doctor.registrationNumber || 'Verified on file'}
              />
              <DetailRow
                icon={Building2}
                label="Clinic / Hospital"
                value={doctor.clinicAffiliation || 'Darul Shifa Partner Clinic'}
              />
              <DetailRow
                icon={Clock}
                label="Consultation Fee"
                value={formatBDT(doctor.consultationFee)}
              />
            </dl>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="size-4 text-primary" aria-hidden="true" />
                About {doctor.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-foreground/90">
                {doctor.bio ||
                  `${doctor.name} is a BMDC-verified specialist based in ${
                    doctor.city || 'Dhaka'
                  }, providing evidence-based care through Darul Shifa partner clinics and online consultations.`}
              </p>
              {doctor.specialtyTags && doctor.specialtyTags.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Areas of Expertise
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {doctor.specialtyTags.map((tag) => (
                      <Badge key={tag} variant="muted">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card id="availability" className="scroll-mt-24">
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
              <div className="space-y-1.5">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                  Available Slots
                </CardTitle>
                <CardDescription>
                  Pick a date and time to reserve your consultation. Slots update in real time.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => void refreshSlots()}
                disabled={refreshingSlots}
                aria-label="Refresh available slots"
              >
                <RefreshCw
                  className={cn('size-4', refreshingSlots && 'animate-spin')}
                  aria-hidden="true"
                />
              </Button>
            </CardHeader>
            <CardContent>
              {nextSlot && (
                <p className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-secondary-foreground">
                  <Clock className="size-3.5 text-primary" aria-hidden="true" />
                  Next available:{' '}
                  {formatSlotRange(nextSlot.startTime, nextSlot.endTime)} ·{' '}
                  {nextSlot.mode} · {formatBDT(nextSlot.fee)}
                </p>
              )}
              <AvailabilityPicker slots={slots} onSelectSlot={handleSelectSlot} />
            </CardContent>
          </Card>

          <ReviewsSection reviews={reviews} averageRating={doctor.rating ?? 0} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="border-primary/20 shadow-soft">
            <CardHeader>
              <CardDescription>Consultation Fee</CardDescription>
              <CardTitle className="text-3xl text-primary">
                {formatBDT(doctor.consultationFee)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm text-muted-foreground">
                <p className="flex items-start gap-2">
                  <ShieldCheck
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    BMDC Reg.{' '}
                    <span className="font-medium text-foreground">
                      {doctor.registrationNumber || 'Verified on file'}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Building2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{doctor.clinicAffiliation || 'Darul Shifa Partner Clinic'}</span>
                </p>
                <p className="flex items-start gap-2">
                  {availableModes.length === 1 && availableModes[0] === 'Online' ? (
                    <Video className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  )}
                  <span>
                    {availableModes.length > 0
                      ? availableModes.join(' & ')
                      : 'In-Person & Online'}{' '}
                    consultation
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <CalendarDays
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {slots.length > 0
                      ? `${slots.length} upcoming ${slots.length === 1 ? 'slot' : 'slots'}`
                      : 'No upcoming slots yet'}
                  </span>
                </p>
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={slots.length === 0}
                onClick={scrollToAvailability}
              >
                <CalendarDays className="size-4" aria-hidden="true" />
                {slots.length > 0 ? 'Book Appointment' : 'No Slots Available'}
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Selecting a slot holds it for 10 minutes while you pay securely with Stripe. Your
                appointment is confirmed the moment payment succeeds.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                Verified Care Pledge
              </p>
              <p>
                Every specialist on Darul Shifa is checked against BMDC registration records before
                their profile goes live. Fees are always shown in Bangladeshi Taka (BDT).
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      <BookingDialog
        doctor={doctor}
        slot={bookingSlot}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        onSlotUnavailable={handleSlotUnavailable}
      />
    </main>
  );
}
