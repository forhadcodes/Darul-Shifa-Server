'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  CircleCheck,
  CircleX,
  Clock,
  FileText,
  MapPin,
  RefreshCw,
  Search,
  Stethoscope,
  UserCheck,
  UserX,
  Video,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { AppointmentStatus, PaymentStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatReviewDate, formatSlotDate, initialsFor } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { AdminBooking } from '@/types/admin';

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

type BookingFilter = 'all' | AppointmentStatus;

const FILTERS: Array<{ key: BookingFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Confirmed', label: 'Confirmed' },
  { key: 'In-Progress', label: 'In-Progress' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

function BookingSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3.5 w-60 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-5 w-28 rounded-md" />
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-3.5 w-40" />
      </CardContent>
    </Card>
  );
}

export interface BookingsAdminPanelProps {
  bookings: AdminBooking[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** Read-only admin view of every appointment across the platform. */
export function BookingsAdminPanel({
  bookings,
  loading,
  error,
  onRetry,
}: BookingsAdminPanelProps) {
  const [filter, setFilter] = useState<BookingFilter>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const result: Record<BookingFilter, number> = {
      all: bookings.length,
      Pending: 0,
      Confirmed: 0,
      'In-Progress': 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const booking of bookings) result[booking.status] += 1;
    return result;
  }, [bookings]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (filter !== 'all' && booking.status !== filter) return false;
      if (!needle) return true;
      const haystack = [
        booking._id,
        booking.patient?.name,
        booking.patient?.email,
        booking.doctor?.name,
        booking.doctor?.email,
        booking.doctor?.registrationNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [bookings, filter, query]);

  const hasFilters = filter !== 'all' || query.trim().length > 0;

  if (loading && bookings.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading bookings">
        <Skeleton className="h-9 w-full max-w-sm rounded-md" />
        <BookingSkeleton />
        <BookingSkeleton />
        <BookingSkeleton />
      </div>
    );
  }

  if (error && bookings.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <CalendarDays className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load bookings</p>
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

  if (bookings.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CalendarDays className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No bookings yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Appointments created by patients will appear here with doctor, schedule and payment
              details.
            </p>
          </div>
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

      <div className="relative w-full sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search patient, doctor or BMDC…"
          aria-label="Search bookings"
          className="pr-8 pl-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter bookings by status"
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

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Search className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">No matching bookings</p>
              <p className="text-xs text-muted-foreground">
                Try another status or search term.
              </p>
            </div>
            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => {
            const statusMeta = STATUS_META[booking.status];
            const paymentMeta = PAYMENT_META[booking.paymentStatus] ?? PAYMENT_META.Pending;
            const StatusIcon = statusMeta.icon;
            const patientName = booking.patient?.name ?? 'Patient';
            const doctorName = booking.doctor?.name ?? 'Doctor';
            const created = booking.createdAt ? formatReviewDate(booking.createdAt) : '';
            return (
              <Card key={booking._id}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
                      >
                        {initialsFor(patientName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">{patientName}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                          {booking.patient?.email && <span>{booking.patient.email}</span>}
                          {booking.patient?.phone && <span>· {booking.patient.phone}</span>}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-foreground">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Stethoscope
                              className="size-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            {doctorName}
                          </span>
                          {booking.doctor?.registrationNumber && (
                            <span className="text-muted-foreground">
                              BMDC {booking.doctor.registrationNumber}
                            </span>
                          )}
                          {booking.doctor?.department && (
                            <span className="text-muted-foreground">
                              · {booking.doctor.department}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className={cn('gap-1', statusMeta.className)}>
                        <StatusIcon className="size-3" aria-hidden="true" />
                        {booking.status}
                      </Badge>
                      <Badge variant="outline" className={paymentMeta.className}>
                        {paymentMeta.label}
                      </Badge>
                      {booking.attendance !== 'Unmarked' && (
                        <Badge
                          variant="secondary"
                          className={cn(
                            'gap-1',
                            booking.attendance === 'No-Show' &&
                              'bg-destructive/10 text-destructive',
                          )}
                        >
                          {booking.attendance === 'Present' ? (
                            <UserCheck className="size-3" aria-hidden="true" />
                          ) : (
                            <UserX className="size-3" aria-hidden="true" />
                          )}
                          {booking.attendance}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      {formatSlotDate(booking.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      {booking.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      {booking.mode === 'Online' ? (
                        <Video className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      ) : (
                        <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      )}
                      {booking.mode} consultation
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                      <Wallet className="size-3.5 shrink-0" aria-hidden="true" />
                      {formatBDT(booking.fee)}
                    </span>
                  </div>

                  {booking.symptoms && (
                    <div className="rounded-lg bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">Symptoms: </span>
                      {booking.symptoms}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <span className="rounded-md border border-border/70 bg-background px-1.5 py-0.5 font-mono font-medium text-foreground">
                        #{booking._id.slice(-6).toUpperCase()}
                      </span>
                      {created && <span>Created {created}</span>}
                    </span>
                    {booking.prescription && (
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <FileText className="size-3.5" aria-hidden="true" />
                        Prescription recorded
                      </span>
                    )}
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
