'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CalendarDays,
  CircleCheck,
  CircleX,
  LayoutDashboard,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { PaymentResultShell } from '@/components/payment/PaymentResultShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type {
  CancelPaymentResponse,
  PaymentReceipt,
  PaymentRecord,
} from '@/types/payment';

type Phase = 'working' | 'done';

interface CancelResult {
  payment: PaymentRecord;
  receipt: PaymentReceipt;
}

function CancelContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id')?.trim() ?? '';
  const { isPending, isAuthenticated } = useAuth();

  const [phase, setPhase] = useState<Phase>(sessionId ? 'working' : 'done');
  const [result, setResult] = useState<CancelResult | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setPhase('done');
      return;
    }
    if (isPending) {
      setPhase('working');
      return;
    }
    if (!isAuthenticated) {
      // The Stripe session still expires on its own and the hold cleaner frees the slot.
      setPhase('done');
      return;
    }

    const controller = new AbortController();
    setPhase('working');

    // Let AuthProvider register its JWT provider for this commit before cancelling.
    const timer = window.setTimeout(() => {
      api
        .post<CancelPaymentResponse>(
          '/payments/cancel',
          { session_id: sessionId },
          { signal: controller.signal },
        )
        .then((res) => {
          if (controller.signal.aborted) return;
          setResult(res.data);
          setPhase('done');
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          // Cancelling is best-effort: Stripe expiry + the hold cleaner still release the slot.
          setPhase('done');
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sessionId, isPending, isAuthenticated]);

  if (phase === 'working') {
    return (
      <PaymentResultShell
        icon={Loader2}
        iconClassName="animate-spin"
        title="Updating your checkout…"
        description="Please wait while we close the Stripe session and release your held slot."
      />
    );
  }

  const paidPayment = result?.payment.status === 'Paid' ? result : null;

  if (paidPayment) {
    const successHref = sessionId
      ? `/payment/success?session_id=${encodeURIComponent(sessionId)}`
      : '/payment/success';
    return (
      <PaymentResultShell
        icon={CircleCheck}
        title="Payment already completed"
        description="Good news — this checkout was actually paid, so your appointment is confirmed. Open your receipt to see the full details."
        actions={
          <>
            <Button asChild>
              <Link href={successHref}>View Payment Receipt</Link>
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

  const payment = result?.payment ?? null;
  const receipt = result?.receipt ?? null;
  const doctorId = receipt?.doctor?.id ?? payment?.doctorId ?? null;

  return (
    <PaymentResultShell
      icon={CircleX}
      tone="muted"
      title="Checkout cancelled"
      description="No payment was taken. Your held slot will be released automatically within 10 minutes so another patient can book it."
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
            <Link href="/">Back to Home</Link>
          </Button>
        </>
      }
    >
      {payment && (
        <div className="w-full rounded-xl border border-border/70 bg-muted/30 p-4 text-left text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-foreground">
              {receipt?.doctor?.name ?? 'Consultation'}
            </p>
            <Badge variant="secondary">{payment.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Receipt <span className="font-mono">{receipt?.tranId ?? payment.tranId}</span> ·{' '}
            {formatBDT(receipt?.amount ?? payment.amount)} ·{' '}
            {payment.currency.toUpperCase()}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            The Stripe checkout session has been closed. You can pick another slot whenever you
            are ready — your BDT consultation fee is only charged when a new checkout succeeds.
          </p>
        </div>
      )}
    </PaymentResultShell>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense
      fallback={
        <PaymentResultShell
          icon={Loader2}
          iconClassName="animate-spin"
          title="Updating your checkout…"
          description="Please wait while we close the Stripe session and release your held slot."
        />
      }
    >
      <CancelContent />
    </Suspense>
  );
}
