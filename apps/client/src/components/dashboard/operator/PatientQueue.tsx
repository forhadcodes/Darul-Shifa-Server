'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CalendarClock,
  CalendarDays,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Stethoscope,
  UserCheck,
  UserRound,
  UserX,
  Video,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { AppointmentStatus, PaymentStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatSlotDate, initialsFor } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type {
  OperatorAppointment,
  OperatorAttendanceValue,
  OperatorStatusTarget,
} from '@/types/operator';

const STATUS_META: Record<AppointmentStatus, { className: string; icon: LucideIcon }> = {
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

const PAYMENT_META: Record<PaymentStatus, { label: string; className: string }> = {
  Pending: {
    label: 'Unpaid',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  },
  Paid: {
    label: 'Paid',
    className: 'border-primary/30 bg-primary/10 text-primary',
  },
  Failed: {
    label: 'Payment failed',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
  Cancelled: {
    label: 'Payment cancelled',
    className: 'border-border bg-muted text-muted-foreground',
  },
};

const NEXT_ACTION: Partial<
  Record<AppointmentStatus, { next: OperatorStatusTarget; label: string; icon: LucideIcon }>
> = {
  Pending: { next: 'Confirmed', label: 'Confirm Appointment', icon: Check },
  Confirmed: { next: 'In-Progress', label: 'Start Consultation', icon: Stethoscope },
  'In-Progress': { next: 'Completed', label: 'Complete Visit', icon: CircleCheck },
};

type QueueFilter = 'all' | 'active' | 'completed' | 'cancelled';

const FILTERS: Array<{ key: QueueFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function matchesFilter(status: AppointmentStatus, filter: QueueFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'active') {
    return status === 'Pending' || status === 'Confirmed' || status === 'In-Progress';
  }
  if (filter === 'completed') return status === 'Completed';
  return status === 'Cancelled';
}

const STATUS_ORDER: Record<AppointmentStatus, number> = {
  'In-Progress': 0,
  Confirmed: 1,
  Pending: 2,
  Completed: 3,
  Cancelled: 4,
};

function PatientAvatar({ name, image }: { name: string; image?: string | null }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(image) && !failed;

  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
    >
      {showImage ? (
        // Patient avatars may come from any OAuth, ImgBB, or Gravatar origin.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image ?? ''}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : initialsFor(name || 'Patient')}
    </span>
  );
}

function QueueSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="flex gap-4 p-4 sm:p-5">
        <Skeleton className="size-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-64 max-w-full" />
          <div className="grid gap-2 sm:grid-cols-3">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          <Skeleton className="h-14 w-full rounded-lg" />
          <div className="flex items-center justify-between pt-1">
            <Skeleton className="h-8 w-52 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-md" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export interface PatientQueueProps {
  appointments: OperatorAppointment[];
  loading: boolean;
  error: string | null;
  busyAction: string | null;
  onRetry: () => void;
  onStatusChange: (appointment: OperatorAppointment, next: OperatorStatusTarget) => void;
  onAttendance: (appointment: OperatorAppointment, attendance: OperatorAttendanceValue) => void;
  onPrescription: (appointment: OperatorAppointment) => void;
}

export function PatientQueue({
  appointments,
  loading,
  error,
  busyAction,
  onRetry,
  onStatusChange,
  onAttendance,
  onPrescription,
}: PatientQueueProps) {
  const [filter, setFilter] = useState<QueueFilter>('all');

  const counts = useMemo(() => {
    const result: Record<QueueFilter, number> = {
      all: appointments.length,
      active: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const appointment of appointments) {
      if (matchesFilter(appointment.status, 'active')) result.active += 1;
      else if (appointment.status === 'Completed') result.completed += 1;
      else if (appointment.status === 'Cancelled') result.cancelled += 1;
    }
    return result;
  }, [appointments]);

  const visible = useMemo(
    () =>
      appointments
        .filter((appointment) => matchesFilter(appointment.status, filter))
        .slice()
        .sort((a, b) => {
          const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
          if (statusDiff !== 0) return statusDiff;
          const done = a.status === 'Completed' || a.status === 'Cancelled';
          const dateDiff = done ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
          return dateDiff || a.timeSlot.localeCompare(b.timeSlot);
        }),
    [appointments, filter],
  );

  if (loading && appointments.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading patient queue">
        <QueueSkeleton />
        <QueueSkeleton />
        <QueueSkeleton />
      </div>
    );
  }

  if (error && appointments.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <UserRound className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load your patient queue</p>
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
            <UserRound className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No patients in your queue yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Once patients book and pay for your published slots, their details appear here for
              confirmation, attendance and consultation notes.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard/operator?tab=slots">
              <CalendarClock className="size-4" aria-hidden="true" />
              Manage Chamber Slots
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

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter patient queue"
      >
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] leading-4 font-bold',
                  active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm font-semibold text-foreground">
              No {filter === 'active' ? 'active' : filter} appointments
            </p>
            <p className="text-xs text-muted-foreground">
              Switch the filter to see the rest of your patient queue.
            </p>
            <Button type="button" size="sm" variant="outline" onClick={() => setFilter('all')}>
              Show all patients
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {visible.map((appointment) => {
            const patientName = appointment.patient?.name ?? 'Patient';
            const patientImage = appointment.patient?.avatar || appointment.patient?.image || null;
            const statusMeta = STATUS_META[appointment.status];
            const paymentMeta = PAYMENT_META[appointment.paymentStatus] ?? PAYMENT_META.Pending;
            const StatusIcon = statusMeta.icon;
            const nextAction = NEXT_ACTION[appointment.status];
            const NextIcon = nextAction?.icon;
            const canMarkAttendance = ['Confirmed', 'In-Progress', 'Completed'].includes(
              appointment.status,
            );
            const canEditPrescription =
              appointment.status === 'In-Progress' || appointment.status === 'Completed';
            const actionBusy = busyAction !== null;
            const statusBusy = (next: OperatorStatusTarget) =>
              busyAction === `status:${appointment._id}:${next}`;
            const attendanceBusy = (value: OperatorAttendanceValue) =>
              busyAction === `attendance:${appointment._id}:${value}`;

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
                    <PatientAvatar name={patientName} image={patientImage} />

                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-base font-bold text-foreground">{patientName}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {appointment.patient?.email && (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="size-3.5 text-primary" aria-hidden="true" />
                                {appointment.patient.email}
                              </span>
                            )}
                            {appointment.patient?.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="size-3.5 text-primary" aria-hidden="true" />
                                {appointment.patient.phone}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={cn('gap-1', statusMeta.className)}
                          >
                            <StatusIcon className="size-3" aria-hidden="true" />
                            {appointment.status}
                          </Badge>
                          <Badge variant="outline" className={paymentMeta.className}>
                            {paymentMeta.label}
                          </Badge>
                          {appointment.attendance !== 'Unmarked' && (
                            <Badge
                              variant={
                                appointment.attendance === 'Present' ? 'secondary' : 'destructive'
                              }
                              className="gap-1"
                            >
                              {appointment.attendance === 'Present' ? (
                                <UserCheck className="size-3" aria-hidden="true" />
                              ) : (
                                <UserX className="size-3" aria-hidden="true" />
                              )}
                              {appointment.attendance}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          {formatSlotDate(appointment.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                          {appointment.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {appointment.mode === 'Online' ? (
                            <Video
                              className="size-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="size-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          )}
                          {appointment.mode} consultation
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                          <Wallet className="size-3.5 shrink-0" aria-hidden="true" />
                          {formatBDT(appointment.fee)}
                        </span>
                      </div>

                      {appointment.symptoms && (
                        <div className="rounded-lg bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-semibold text-foreground">Symptoms: </span>
                          {appointment.symptoms}
                        </div>
                      )}

                      {(appointment.prescription || appointment.consultationNotes) && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                          <FileText className="size-3.5" aria-hidden="true" />
                          Prescription and consultation notes recorded
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                        {appointment.status === 'Cancelled' && (
                          <span className="text-xs text-muted-foreground">
                            Cancelled by the patient — the slot has been released.
                          </span>
                        )}

                        {canMarkAttendance && (
                          <div
                            className="inline-flex items-center gap-0.5 rounded-lg border border-border/70 bg-muted/30 p-0.5"
                            role="group"
                            aria-label={`Attendance for ${patientName}`}
                          >
                            <button
                              type="button"
                              aria-pressed={appointment.attendance === 'Present'}
                              disabled={actionBusy || appointment.attendance === 'Present'}
                              onClick={() => onAttendance(appointment, 'Present')}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed',
                                appointment.attendance === 'Present'
                                  ? 'bg-primary text-primary-foreground shadow-sm'
                                  : 'text-muted-foreground hover:text-foreground',
                              )}
                            >
                              {attendanceBusy('Present') ? (
                                <Loader2
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <UserCheck className="size-3.5" aria-hidden="true" />
                              )}
                              Present
                            </button>
                            <button
                              type="button"
                              aria-pressed={appointment.attendance === 'No-Show'}
                              disabled={actionBusy || appointment.attendance === 'No-Show'}
                              onClick={() => onAttendance(appointment, 'No-Show')}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed',
                                appointment.attendance === 'No-Show'
                                  ? 'bg-destructive text-destructive-foreground shadow-sm'
                                  : 'text-muted-foreground hover:text-destructive',
                              )}
                            >
                              {attendanceBusy('No-Show') ? (
                                <Loader2
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <UserX className="size-3.5" aria-hidden="true" />
                              )}
                              No-Show
                            </button>
                          </div>
                        )}

                        {nextAction && NextIcon && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionBusy}
                            onClick={() => onStatusChange(appointment, nextAction.next)}
                          >
                            {statusBusy(nextAction.next) ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <NextIcon className="size-4" aria-hidden="true" />
                            )}
                            {nextAction.label}
                          </Button>
                        )}

                        {canEditPrescription && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onPrescription(appointment)}
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            {appointment.prescription
                              ? 'Edit Prescription & Notes'
                              : 'Add Prescription & Notes'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
