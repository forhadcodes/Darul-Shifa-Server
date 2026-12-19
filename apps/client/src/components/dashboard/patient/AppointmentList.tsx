'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Ban,
  CalendarDays,
  CircleCheck,
  CircleX,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  Stethoscope,
  Video,
  type LucideIcon,
} from 'lucide-react';
import type { AppointmentStatus, PaymentStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatSlotDate, initialsFor } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { PatientAppointment } from '@/types/patient';

const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { className: string; icon: LucideIcon }
> = {
  Pending: {
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  Confirmed: {
    className: 'border-primary/30 bg-primary/10 text-primary',
    icon: CalendarDays,
  },
  'In-Progress': {
    className: 'border-accent/40 bg-accent/15 text-accent-foreground',
    icon: Activity,
  },
  Completed: {
    className: 'border-border bg-muted text-muted-foreground',
    icon: CircleCheck,
  },
  Cancelled: {
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
    icon: CircleX,
  },
};

const PAYMENT_META: Record<PaymentStatus, { label: string; className: string; icon: LucideIcon }> = {
  Pending: {
    label: 'Unpaid',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  Paid: {
    label: 'Paid',
    className: 'border-primary/30 bg-primary/10 text-primary',
    icon: CircleCheck,
  },
  Failed: {
    label: 'Payment failed',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
    icon: CircleX,
  },
  Cancelled: {
    label: 'Payment cancelled',
    className: 'border-border bg-muted text-muted-foreground',
    icon: Ban,
  },
};

const STATUS_ORDER: Record<AppointmentStatus, number> = {
  Pending: 0,
  Confirmed: 1,
  'In-Progress': 2,
  Completed: 3,
  Cancelled: 4,
};

function DoctorAvatar({ name, image }: { name: string; image?: string | null }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(image) && !failed;

  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
    >
      {showImage ? (
        // Doctor avatars may come from any OAuth, ImgBB, or Pravatar origin.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image ?? ''}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initialsFor(name || 'Doctor')
      )}
    </span>
  );
}

function AppointmentSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="flex gap-4 p-4 sm:p-5">
        <Skeleton className="size-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-5 w-24 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-64" />
          <div className="grid gap-2 sm:grid-cols-3">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
          <div className="flex items-center justify-between pt-2">
            <Skeleton className="h-9 w-36 rounded-md" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export interface AppointmentListProps {
  appointments: PatientAppointment[];
  loading: boolean;
  error: string | null;
  busyAction: string | null;
  reviewedIds: Set<string>;
  onRetry: () => void;
  onPay: (appointment: PatientAppointment) => void;
  onCancelRequest: (appointment: PatientAppointment) => void;
  onViewPrescription: (appointment: PatientAppointment) => void;
  onReview: (appointment: PatientAppointment) => void;
}

export function AppointmentList({
  appointments,
  loading,
  error,
  busyAction,
  reviewedIds,
  onRetry,
  onPay,
  onCancelRequest,
  onViewPrescription,
  onReview,
}: AppointmentListProps) {
  const sorted = useMemo(
    () =>
      appointments
        .slice()
        .sort(
          (a, b) =>
            STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
            b.date.localeCompare(a.date) ||
            b.timeSlot.localeCompare(a.timeSlot),
        ),
    [appointments],
  );

  if (loading && appointments.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading appointments">
        <AppointmentSkeleton />
        <AppointmentSkeleton />
        <AppointmentSkeleton />
      </div>
    );
  }

  if (error && appointments.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <CalendarDays className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load your appointments</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (appointments.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CalendarDays className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No appointments yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Book an in-person or online consultation with a BMDC-verified specialist. Your
              appointments and prescriptions will appear here.
            </p>
          </div>
          <Button asChild>
            <Link href="/doctors">
              <Stethoscope className="size-4" aria-hidden="true" />
              Find a Doctor
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          <span>{error}</span>
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      )}

      <p className="text-xs font-medium text-muted-foreground">
        {sorted.length} {sorted.length === 1 ? 'booking' : 'bookings'} found
      </p>

      <div className="space-y-4">
        {sorted.map((appointment) => {
          const doctorName = appointment.doctor?.name ?? 'Doctor consultation';
          const doctorImage = appointment.doctor?.avatar || appointment.doctor?.image || null;
          const statusMeta = APPOINTMENT_STATUS_META[appointment.status];
          const paymentMeta = PAYMENT_META[appointment.paymentStatus] ?? PAYMENT_META.Pending;
          const StatusIcon = statusMeta.icon;
          const PaymentIcon = paymentMeta.icon;
          const hasPrescription = Boolean(
            appointment.prescription || appointment.consultationNotes,
          );
          const isPaying = busyAction === `pay:${appointment._id}`;
          const isCancelling = busyAction === `cancel:${appointment._id}`;
          const actionBusy = busyAction !== null;
          const reviewed = reviewedIds.has(appointment._id);
          const clinicMeta = [
            appointment.doctor?.department,
            appointment.doctor?.clinicAffiliation,
          ].filter(Boolean);

          return (
            <Card
              key={appointment._id}
              className={cn(
                'overflow-hidden transition-colors hover:border-primary/25',
                appointment.status === 'Cancelled' && 'opacity-85',
              )}
            >
              <CardContent className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <DoctorAvatar name={doctorName} image={doctorImage} />

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/doctors/${appointment.doctorId}`}
                          className="text-base font-bold text-foreground transition-colors hover:text-primary"
                        >
                          {doctorName}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {clinicMeta.length > 0
                            ? clinicMeta.join(' · ')
                            : 'Darul Shifa partner clinic'}
                        </p>
                        {appointment.doctor?.registrationNumber && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            <ShieldCheck className="size-3" aria-hidden="true" />
                            BMDC Reg. {appointment.doctor.registrationNumber}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className={cn('gap-1', statusMeta.className)}>
                          <StatusIcon className="size-3" aria-hidden="true" />
                          {appointment.status}
                        </Badge>
                        <Badge variant="outline" className={cn('gap-1', paymentMeta.className)}>
                          <PaymentIcon className="size-3" aria-hidden="true" />
                          {paymentMeta.label}
                        </Badge>
                        {appointment.attendance && appointment.attendance !== 'Unmarked' && (
                          <Badge variant="muted">{appointment.attendance}</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        {formatSlotDate(appointment.date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        {appointment.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {appointment.mode === 'Online' ? (
                          <Video className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        ) : (
                          <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        )}
                        {appointment.mode} consultation
                      </span>
                    </div>

                    {appointment.symptoms && (
                      <div className="rounded-lg bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                        <span className="font-semibold text-foreground">Symptoms: </span>
                        {appointment.symptoms}
                      </div>
                    )}

                    {appointment.status === 'Completed' && hasPrescription && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                        <FileText className="size-3.5" aria-hidden="true" />
                        Prescription and consultation notes are available
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                      {appointment.status === 'Pending' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionBusy}
                            onClick={() => onPay(appointment)}
                          >
                            {isPaying ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <CreditCard className="size-4" aria-hidden="true" />
                            )}
                            {isPaying
                              ? 'Opening Stripe…'
                              : `${
                                  appointment.paymentStatus === 'Pending' ? 'Pay Now' : 'Retry Payment'
                                } · ${formatBDT(appointment.fee)}`}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actionBusy}
                            onClick={() => onCancelRequest(appointment)}
                          >
                            {isCancelling ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Ban className="size-4" aria-hidden="true" />
                            )}
                            {isCancelling ? 'Cancelling…' : 'Cancel Booking'}
                          </Button>
                        </>
                      )}

                      {(appointment.status === 'Confirmed' ||
                        appointment.status === 'In-Progress' ||
                        appointment.status === 'Completed') &&
                        hasPrescription && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onViewPrescription(appointment)}
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            View Prescription
                          </Button>
                        )}

                      {appointment.status === 'Completed' && !reviewed && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onReview(appointment)}
                        >
                          <Star className="size-4" aria-hidden="true" />
                          Leave a Review
                        </Button>
                      )}

                      {appointment.status === 'Completed' && reviewed && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <CircleCheck className="size-4 text-primary" aria-hidden="true" />
                          Review submitted
                        </span>
                      )}

                      {appointment.status === 'Cancelled' && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/doctors/${appointment.doctorId}`}>Book Again</Link>
                        </Button>
                      )}

                      <span className="ml-auto text-sm font-bold text-primary">
                        {formatBDT(appointment.fee)}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
