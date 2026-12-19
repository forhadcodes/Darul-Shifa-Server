'use client';

import Link from 'next/link';
import {
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  Download,
  Loader2,
  ReceiptText,
  RefreshCw,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';
import type { PaymentStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatSlotDate } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { PaymentRecord } from '@/types/payment';
import type { PatientAppointment } from '@/types/patient';

const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string; icon: LucideIcon }
> = {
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
    label: 'Failed',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
    icon: CircleX,
  },
  Cancelled: {
    label: 'Cancelled',
    className: 'border-border bg-muted text-muted-foreground',
    icon: Ban,
  },
};

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function PaymentSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="flex items-center gap-4">
        <Skeleton className="size-11 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3.5 w-64" />
          <Skeleton className="h-3.5 w-40" />
        </div>
        <div className="hidden space-y-2 sm:block">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

export interface PaymentHistoryProps {
  payments: PaymentRecord[];
  appointments: PatientAppointment[];
  loading: boolean;
  error: string | null;
  downloadingTranId: string | null;
  onDownload: (tranId: string) => void;
  onRetry: () => void;
}

export function PaymentHistory({
  payments,
  appointments,
  loading,
  error,
  downloadingTranId,
  onDownload,
  onRetry,
}: PaymentHistoryProps) {
  const appointmentById = new Map(appointments.map((item) => [item._id, item]));
  const totalPaid = payments
    .filter((payment) => payment.status === 'Paid')
    .reduce((sum, payment) => sum + (Number.isFinite(payment.amount) ? payment.amount : 0), 0);

  if (loading && payments.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading payment history">
        <PaymentSkeleton />
        <PaymentSkeleton />
        <PaymentSkeleton />
      </div>
    );
  }

  if (error && payments.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ReceiptText className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load your payments</p>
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

  if (payments.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ReceiptText className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No payments yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Once you pay for a consultation through Stripe, your transactions and downloadable
              BDT receipts will appear here.
            </p>
          </div>
          <Button asChild>
            <Link href="/doctors">
              <Stethoscope className="size-4" aria-hidden="true" />
              Book a Consultation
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

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          {payments.length} {payments.length === 1 ? 'transaction' : 'transactions'}
        </span>
        <span className="font-semibold text-foreground">
          Total paid: <span className="font-bold text-primary">{formatBDT(totalPaid)}</span>
        </span>
      </div>

      <ul className="space-y-3">
        {payments.map((payment) => {
          const meta = PAYMENT_STATUS_META[payment.status] ?? PAYMENT_STATUS_META.Pending;
          const StatusIcon = meta.icon;
          const appointment = appointmentById.get(payment.bookingRef);
          const doctorName = appointment?.doctor?.name ?? 'Doctor consultation';
          const doctorId = appointment?.doctorId ?? payment.doctorId;
          const isPaid = payment.status === 'Paid';
          const downloading = downloadingTranId === payment.tranId;

          return (
            <li key={payment._id ?? payment.tranId}>
              <Card className="transition-colors hover:border-primary/25">
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                      aria-hidden="true"
                    >
                      <ReceiptText className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/doctors/${doctorId}`}
                          className="truncate font-semibold text-foreground transition-colors hover:text-primary"
                        >
                          {doctorName}
                        </Link>
                        <Badge variant="outline" className={cn('gap-1', meta.className)}>
                          <StatusIcon className="size-3" aria-hidden="true" />
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Receipt <span className="font-mono">{payment.tranId}</span> ·{' '}
                        {formatDateTime(payment.paidAt ?? payment.createdAt)}
                      </p>
                      {appointment && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatSlotDate(appointment.date)} · {appointment.timeSlot} ·{' '}
                          {appointment.mode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-2">
                    <p className="text-base font-bold text-primary">
                      {formatBDT(payment.amount)}{' '}
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {payment.currency.toUpperCase()}
                      </span>
                    </p>
                    {isPaid ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={downloadingTranId !== null}
                        onClick={() => onDownload(payment.tranId)}
                      >
                        {downloading ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="size-4" aria-hidden="true" />
                        )}
                        {downloading ? 'Preparing PDF…' : 'Download PDF Receipt'}
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        Receipt unlocks after payment
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
