'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
  CircleCheck,
  CircleX,
  Clock,
  CreditCard,
  Download,
  LayoutDashboard,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { PaymentResultShell } from '@/components/payment/PaymentResultShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth/AuthProvider';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { formatSlotDate } from '@/lib/format';
import { downloadInvoicePdf } from '@/lib/pdfGenerator';
import { cn, formatBDT } from '@/lib/utils';
import type {
  PaymentReceipt,
  PaymentRecord,
  VerifyPaymentResponse,
} from '@/types/payment';

type VerifyState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'auth' }
  | { kind: 'error'; message: string }
  | { kind: 'result'; payment: PaymentRecord; receipt: PaymentReceipt };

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

function ReceiptItem({
  label,
  children,
  hint,
  mono = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/60 p-3 text-left">
      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          'mt-1 text-sm font-semibold break-words text-foreground',
          mono && 'font-mono text-xs sm:text-[13px]',
        )}
      >
        {children}
      </dd>
      {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

function PaidView({
  payment,
  receipt,
}: {
  payment: PaymentRecord;
  receipt: PaymentReceipt;
}) {
  const toast = useToast();
  const doctorId = receipt.doctor?.id ?? payment.doctorId;
  const doctorName = receipt.doctor?.name ?? 'your doctor';
  const appointment = receipt.appointment;

  function handleDownload() {
    try {
      downloadInvoicePdf(receipt);
      toast.success('Invoice downloaded', {
        description: `Saved as darul-shifa-invoice-${receipt.tranId}.pdf`,
      });
    } catch {
      toast.error('Could not generate the invoice PDF', {
        description: 'Please try again or contact support with your receipt number.',
      });
    }
  }

  return (
    <PaymentResultShell
      icon={CircleCheck}
      tone="brand"
      title="Payment successful"
      description={`Your appointment with ${doctorName} is confirmed. A receipt has been recorded in your patient account.`}
      actions={
        <>
          <Button type="button" onClick={handleDownload}>
            <Download className="size-4" aria-hidden="true" />
            Download PDF Invoice
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/patient">
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Patient Dashboard
            </Link>
          </Button>
          {doctorId && (
            <Button asChild variant="ghost">
              <Link href={`/doctors/${doctorId}`}>View Doctor Profile</Link>
            </Button>
          )}
        </>
      }
    >
      <div className="w-full space-y-3 text-left">
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold tracking-widest text-primary uppercase">
                Darul Shifa Doctor Portal
              </p>
              <p className="text-sm font-bold text-foreground">Payment Receipt</p>
            </div>
            <Badge variant="outline" className="gap-1 border-primary/30 text-primary">
              <CircleCheck className="size-3" aria-hidden="true" />
              Paid
            </Badge>
          </div>

          <dl className="grid gap-3 p-4 sm:grid-cols-2">
            <ReceiptItem label="Receipt No" mono>
              {receipt.tranId}
            </ReceiptItem>
            <ReceiptItem label="Booking Reference" mono>
              {receipt.bookingRef}
            </ReceiptItem>

            <ReceiptItem
              label="Patient"
              hint={
                [receipt.patient?.email, receipt.patient?.phone].filter(Boolean).join(' · ') ||
                undefined
              }
            >
              {receipt.patient?.name ?? 'Patient'}
            </ReceiptItem>
            <ReceiptItem
              label="Consulting Doctor"
              hint={
                [receipt.doctor?.department, receipt.doctor?.clinicAffiliation]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
            >
              {doctorName}
              <span className="mt-1 block text-xs font-semibold text-primary">
                BMDC Reg. {receipt.doctor?.registrationNumber ?? 'Verified on file'}
              </span>
            </ReceiptItem>

            <ReceiptItem
              label="Appointment"
              hint={
                appointment
                  ? `${appointment.mode} consultation · ${appointment.status}`
                  : undefined
              }
            >
              {appointment
                ? `${formatSlotDate(appointment.date)} · ${appointment.timeSlot}`
                : 'Appointment details unavailable'}
            </ReceiptItem>
            <ReceiptItem
              label="Amount Paid"
              hint={`${receipt.currency.toUpperCase()} · Processed by Stripe`}
            >
              <span className="text-base font-bold text-primary">
                {formatBDT(receipt.amount)}
              </span>
            </ReceiptItem>

            <ReceiptItem label="Paid On">{formatDateTime(receipt.paidAt)}</ReceiptItem>
            <ReceiptItem label="Payment Status">
              <Badge variant="secondary">{payment.status}</Badge>
            </ReceiptItem>
          </dl>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Payment was verified securely with Stripe. Keep this receipt for your records — it
            includes your doctor&apos;s BMDC registration number, and you can also download it as
            a PDF anytime from your patient dashboard.
          </p>
        </div>
      </div>
    </PaymentResultShell>
  );
}

function PendingView({
  payment,
  receipt,
  onRetry,
}: {
  payment: PaymentRecord;
  receipt: PaymentReceipt;
  onRetry: () => void;
}) {
  return (
    <PaymentResultShell
      icon={Clock}
      tone="warning"
      title="Payment is still processing"
      description="Stripe has not finalised this payment yet. Your slot remains held while we wait for confirmation — this usually takes a few seconds."
      actions={
        <>
          <Button type="button" onClick={onRetry}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Verify Again
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/patient">
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Patient Dashboard
            </Link>
          </Button>
        </>
      }
    >
      <div className="w-full rounded-xl border border-border/70 bg-muted/30 p-4 text-left text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-foreground">
            {receipt.doctor?.name ?? 'Consultation'}
          </p>
          <Badge variant="secondary" className="gap-1">
            <Clock className="size-3" aria-hidden="true" />
            {payment.status}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Receipt <span className="font-mono">{receipt.tranId}</span> ·{' '}
          {formatBDT(receipt.amount)} · {receipt.currency.toUpperCase()}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          If you completed payment, wait a moment and tap <strong>Verify Again</strong>. The
          appointment is confirmed automatically as soon as Stripe reports the payment as paid.
        </p>
      </div>
    </PaymentResultShell>
  );
}

function NotCompletedView({
  payment,
  receipt,
}: {
  payment: PaymentRecord;
  receipt: PaymentReceipt;
}) {
  const doctorId = receipt.doctor?.id ?? payment.doctorId;
  const failed = payment.status === 'Failed';

  return (
    <PaymentResultShell
      icon={CircleX}
      tone="danger"
      title={failed ? 'Payment failed' : 'Payment was not completed'}
      description={
        failed
          ? 'Your bank or card provider did not complete this transaction. No appointment is confirmed until payment succeeds.'
          : 'This checkout session was cancelled or expired before payment. No money was captured for this booking.'
      }
      actions={
        <>
          <Button asChild>
            <Link href={doctorId ? `/doctors/${doctorId}` : '/doctors'}>
              <CalendarDays className="size-4" aria-hidden="true" />
              Try Booking Again
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/patient">
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Patient Dashboard
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/doctors">
              <Stethoscope className="size-4" aria-hidden="true" />
              Browse Doctors
            </Link>
          </Button>
        </>
      }
    >
      <div className="w-full rounded-xl border border-border/70 bg-muted/30 p-4 text-left text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-foreground">
            {receipt.doctor?.name ?? 'Consultation'}
          </p>
          <Badge variant="destructive">{payment.status}</Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Receipt <span className="font-mono">{receipt.tranId}</span> ·{' '}
          {formatBDT(receipt.amount)} · {receipt.currency.toUpperCase()}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          If you see a pending charge on your card statement, it was not captured and will be
          released by your bank automatically. Choose another slot to try again.
        </p>
      </div>
    </PaymentResultShell>
  );
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id')?.trim() ?? '';
  const { isPending, isAuthenticated } = useAuth();

  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<VerifyState>({ kind: 'loading' });

  const successPath = sessionId
    ? `/payment/success?session_id=${encodeURIComponent(sessionId)}`
    : '/payment/success';
  const loginHref = `/login?next=${encodeURIComponent(successPath)}`;

  useEffect(() => {
    if (!sessionId) {
      setState({ kind: 'missing' });
      return;
    }
    if (isPending) {
      setState({ kind: 'loading' });
      return;
    }
    if (!isAuthenticated) {
      setState({ kind: 'auth' });
      return;
    }

    const controller = new AbortController();
    setState({ kind: 'loading' });

    // Let AuthProvider register its JWT provider for this commit before verifying.
    const timer = window.setTimeout(() => {
      api
        .get<VerifyPaymentResponse>('/payments/verify', {
          query: { session_id: sessionId },
          signal: controller.signal,
        })
        .then((res) => {
          if (controller.signal.aborted) return;
          setState({
            kind: 'result',
            payment: res.data.payment,
            receipt: res.data.receipt,
          });
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (err instanceof ApiError && err.status === 401) {
            setState({ kind: 'auth' });
            return;
          }
          setState({
            kind: 'error',
            message:
              err instanceof ApiError
                ? err.message
                : 'Unable to verify your payment right now. Please try again.',
          });
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sessionId, isPending, isAuthenticated, attempt]);

  if (state.kind === 'loading') {
    return (
      <PaymentResultShell
        icon={Loader2}
        iconClassName="animate-spin"
        title="Verifying your payment…"
        description="Please wait while we confirm your Stripe checkout and prepare your receipt."
      />
    );
  }

  if (state.kind === 'missing') {
    return (
      <PaymentResultShell
        icon={ReceiptText}
        tone="muted"
        title="No checkout session found"
        description="This page needs a Stripe session reference. If you just completed a payment, open the link from your booking flow or check your patient dashboard."
        actions={
          <>
            <Button asChild>
              <Link href="/doctors">
                Find a Doctor
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/patient">
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Patient Dashboard
              </Link>
            </Button>
          </>
        }
      />
    );
  }

  if (state.kind === 'auth') {
    return (
      <PaymentResultShell
        icon={LockKeyhole}
        tone="muted"
        title="Sign in to verify your payment"
        description="For your security, payment receipts are only visible from the patient account that made the booking. Sign in and you will return to this page automatically."
        actions={
          <>
            <Button asChild>
              <Link href={loginHref}>Sign In to Continue</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/doctors">Browse Doctors</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (state.kind === 'error') {
    return (
      <PaymentResultShell
        icon={CreditCard}
        tone="danger"
        title="We could not verify this payment"
        description={state.message}
        actions={
          <>
            <Button type="button" onClick={() => setAttempt((value) => value + 1)}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try Again
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/patient">
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Patient Dashboard
              </Link>
            </Button>
          </>
        }
      />
    );
  }

  const { payment, receipt } = state;

  if (payment.status === 'Paid') {
    return <PaidView payment={payment} receipt={receipt} />;
  }

  if (payment.status === 'Pending') {
    return (
      <PendingView
        payment={payment}
        receipt={receipt}
        onRetry={() => setAttempt((value) => value + 1)}
      />
    );
  }

  return <NotCompletedView payment={payment} receipt={receipt} />;
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultShell
          icon={Loader2}
          iconClassName="animate-spin"
          title="Verifying your payment…"
          description="Please wait while we confirm your Stripe checkout and prepare your receipt."
        />
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
