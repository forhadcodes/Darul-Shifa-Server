'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CalendarDays,
  CircleCheck,
  CircleX,
  Clock,
  LayoutDashboard,
  Loader2,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { PaymentResultShell } from '@/components/payment/PaymentResultShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type {
  PaymentReceipt,
  PaymentRecord,
  VerifyPaymentResponse,
} from '@/types/payment';

type Phase = 'verifying' | 'ready';

interface VerifyResult {
  payment: PaymentRecord;
  receipt: PaymentReceipt;
}

function FailContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id')?.trim() ?? '';
  const { isPending, isAuthenticated } = useAuth();

  const [phase, setPhase] = useState<Phase>(sessionId ? 'verifying' : 'ready');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const loginHref = `/login?next=${encodeURIComponent(
    sessionId ? `/payment/fail?session_id=${encodeURIComponent(sessionId)}` : '/payment/fail',
  )}`;

  useEffect(() => {
    if (!sessionId) {
      setPhase('ready');
      return;
    }
    if (isPending) {
      setPhase('verifying');
      return;
    }
    if (!isAuthenticated) {
      setPhase('ready');
      return;
    }

    const controller = new AbortController();
    setPhase('verifying');
    setError(null);

    // Let AuthProvider register its JWT provider for this commit before verifying.
    const timer = window.setTimeout(() => {
      api
        .get<VerifyPaymentResponse>('/payments/verify', {
          query: { session_id: sessionId },
          signal: controller.signal,
        })
        .then((res) => {
          if (controller.signal.aborted) return;
          setResult(res.data);
          setPhase('ready');
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (!(err instanceof ApiError && err.status === 401)) {
            setError(
              err instanceof ApiError
                ? err.message
                : 'We could not fetch the latest status of this payment.',
            );
          }
          setPhase('ready');
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sessionId, isPending, isAuthenticated, attempt]);

  if (phase === 'verifying') {
    return (
      <PaymentResultShell
        icon={Loader2}
        iconClassName="animate-spin"
        title="Checking your payment status…"
        description="Please wait while we confirm what happened with your Stripe checkout."
      />
    );
  }

  const payment = result?.payment ?? null;
  const receipt = result?.receipt ?? null;
  const doctorId = receipt?.doctor?.id ?? payment?.doctorId ?? null;

  if (payment?.status === 'Paid') {
    return (
      <PaymentResultShell
        icon={CircleCheck}
        title="Your payment actually succeeded"
        description="Stripe has confirmed this payment, so your appointment is confirmed. Open your receipt to see the full details."
        actions={
          <>
            <Button asChild>
              <Link
                href={
                  sessionId
                    ? `/payment/success?session_id=${encodeURIComponent(sessionId)}`
                    : '/dashboard/patient'
                }
              >
                View Payment Receipt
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

  if (payment?.status === 'Pending') {
    return (
      <PaymentResultShell
        icon={Clock}
        tone="warning"
        title="Payment not confirmed yet"
        description="Stripe has not reported this payment as completed. If your card was charged, wait a moment and check again — your appointment is confirmed automatically once payment clears."
        actions={
          <>
            <Button type="button" onClick={() => setAttempt((value) => value + 1)}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Check Again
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
              {receipt?.doctor?.name ?? 'Consultation'}
            </p>
            <Badge variant="secondary">{payment.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Receipt <span className="font-mono">{receipt?.tranId ?? payment.tranId}</span> ·{' '}
            {formatBDT(receipt?.amount ?? payment.amount)} · {payment.currency.toUpperCase()}
          </p>
        </div>
      </PaymentResultShell>
    );
  }

  return (
    <PaymentResultShell
      icon={CircleX}
      tone="danger"
      title="Payment could not be completed"
      description="Your bank or card provider declined the transaction, or the checkout was interrupted. No appointment is confirmed until payment succeeds."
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
            <Link href="/contact">
              <PhoneCall className="size-4" aria-hidden="true" />
              Contact Support
            </Link>
          </Button>
        </>
      }
    >
      <div className="w-full space-y-3 text-left">
        {payment && (
          <div className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-foreground">
                {receipt?.doctor?.name ?? 'Consultation'}
              </p>
              <Badge variant="destructive">{payment.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Receipt <span className="font-mono">{receipt?.tranId ?? payment.tranId}</span> ·{' '}
              {formatBDT(receipt?.amount ?? payment.amount)} · {payment.currency.toUpperCase()}
            </p>
            {receipt?.appointment && (
              <p className="mt-2 text-xs text-muted-foreground">
                Requested slot: {receipt.appointment.date} · {receipt.appointment.timeSlot} ·{' '}
                {receipt.appointment.mode}
              </p>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between"
          >
            <span>{error}</span>
            {sessionId && isAuthenticated && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAttempt((value) => value + 1)}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            )}
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            You have not been charged for this booking. If you notice a pending charge on your
            card statement, it was not captured and your bank will release it automatically.
            {sessionId && !isAuthenticated && (
              <>
                {' '}
                <Link
                  href={loginHref}
                  className="font-medium text-primary hover:underline"
                >
                  Sign in
                </Link>{' '}
                to see the detailed status of this checkout.
              </>
            )}
          </p>
        </div>
      </div>
    </PaymentResultShell>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultShell
          icon={Loader2}
          iconClassName="animate-spin"
          title="Checking your payment status…"
          description="Please wait while we confirm what happened with your Stripe checkout."
        />
      }
    >
      <FailContent />
    </Suspense>
  );
}
