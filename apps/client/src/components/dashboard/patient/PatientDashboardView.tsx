'use client';

import { Suspense, useEffect, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  CalendarDays,
  CircleCheck,
  CreditCard,
  Heart,
  Loader2,
  RefreshCw,
  Stethoscope,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { RequireAuth, useAuth } from '@/components/auth/AuthProvider';
import { AppointmentList } from '@/components/dashboard/patient/AppointmentList';
import { PaymentHistory } from '@/components/dashboard/patient/PaymentHistory';
import {
  CancelBookingDialog,
  PrescriptionDialog,
  ReviewDialog,
} from '@/components/dashboard/patient/PatientDialogs';
import { WishlistPanel } from '@/components/dashboard/patient/WishlistPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { downloadInvoicePdf } from '@/lib/pdfGenerator';
import { cn, formatBDT } from '@/lib/utils';
import type { DoctorSummary } from '@/types/doctor';
import type { PaymentReceipt, PaymentRecord } from '@/types/payment';
import type {
  AppointmentListResponse,
  PatientAppointment,
  PaymentListResponse,
  WishlistResponse,
} from '@/types/patient';

type TabKey = 'appointments' | 'wishlist' | 'payments';

const TABS: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: 'appointments', label: 'Appointments', icon: CalendarDays },
  { key: 'wishlist', label: 'Wishlist', icon: Heart },
  { key: 'payments', label: 'Payments', icon: CreditCard },
];

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function tabFromParam(value: string | null): TabKey {
  if (value === 'wishlist' || value === 'payments') return value;
  return 'appointments';
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading patient dashboard">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-xl sm:w-96" />
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function PatientDashboardContent() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

  const activeTab = tabFromParam(searchParams.get('tab'));
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  const [reloadKey, setReloadKey] = useState(0);

  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  const [wishlist, setWishlist] = useState<DoctorSummary[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistError, setWishlistError] = useState<string | null>(null);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [downloadingTranId, setDownloadingTranId] = useState<string | null>(null);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());

  const [cancelTarget, setCancelTarget] = useState<PatientAppointment | null>(null);
  const [prescriptionTarget, setPrescriptionTarget] = useState<PatientAppointment | null>(null);
  const [reviewTarget, setReviewTarget] = useState<PatientAppointment | null>(null);

  const anyLoading = appointmentsLoading || paymentsLoading || wishlistLoading;

  useEffect(() => {
    const controller = new AbortController();

    // Let AuthProvider register its JWT provider for this commit before calling the API.
    const timer = window.setTimeout(() => {
      setAppointmentsLoading(true);
      setAppointmentsError(null);
      api
        .get<AppointmentListResponse>('/appointments/my', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setAppointments(res.data ?? []);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setAppointmentsError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load your appointments right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setAppointmentsLoading(false);
        });

      setPaymentsLoading(true);
      setPaymentsError(null);
      api
        .get<PaymentListResponse>('/payments/my', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setPayments(res.data ?? []);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setPaymentsError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load your payment history right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setPaymentsLoading(false);
        });

      setWishlistLoading(true);
      setWishlistError(null);
      api
        .get<WishlistResponse>('/wishlist', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setWishlist(res.data ?? []);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setWishlistError(
            err instanceof ApiError ? err.message : 'Unable to load your saved doctors right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setWishlistLoading(false);
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [reloadKey]);

  function refreshAll() {
    setReloadKey((key) => key + 1);
  }

  function handleTabChange(next: TabKey) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'appointments') params.delete('tab');
    else params.set('tab', next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex];
    if (!nextTab) return;
    handleTabChange(nextTab.key);
    document.getElementById(`tab-${nextTab.key}`)?.focus();
  }

  async function handlePay(appointment: PatientAppointment) {
    if (busyAction) return;
    setBusyAction(`pay:${appointment._id}`);
    try {
      const res = await api.post<{
        success: boolean;
        data: { checkoutUrl: string; sessionId: string; tranId?: string };
      }>('/payments/init', { appointmentId: appointment._id });
      toast.success('Opening secure Stripe checkout…', {
        description: 'Complete payment in BDT to confirm your appointment.',
      });
      window.location.assign(res.data.checkoutUrl);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.info('Payment not available', { description: err.message });
        refreshAll();
      } else {
        toast.error('Could not start payment', {
          description:
            err instanceof ApiError ? err.message : 'Please check your connection and try again.',
        });
      }
      setBusyAction(null);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || busyAction) return;
    const target = cancelTarget;
    setBusyAction(`cancel:${target._id}`);
    try {
      const res = await api.patch<{ success: boolean; data?: PatientAppointment }>(
        `/appointments/${target._id}/cancel`,
      );
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === target._id
            ? {
                ...item,
                status: 'Cancelled',
                updatedAt: res.data?.updatedAt ?? item.updatedAt,
              }
            : item,
        ),
      );
      setCancelTarget(null);
      toast.success('Booking cancelled', {
        description: 'The slot has been released for other patients.',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setCancelTarget(null);
        toast.info('Booking could not be cancelled', { description: err.message });
        refreshAll();
      } else {
        toast.error('Could not cancel booking', {
          description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleWishlist(doctorId: string) {
    if (togglingId) return;
    setTogglingId(doctorId);
    try {
      const res = await api.patch<{
        success: boolean;
        wishlist?: string[];
        data?: { wishlist?: string[] };
      }>(`/wishlist/${doctorId}`);
      const ids = res.wishlist ?? res.data?.wishlist ?? [];
      if (ids.includes(doctorId)) {
        toast.info('Still saved', { description: 'This doctor remains in your wishlist.' });
      } else {
        setWishlist((prev) => prev.filter((doctor) => doctor._id !== doctorId));
        toast.success('Removed from wishlist', {
          description: 'You can save the doctor again from the directory.',
        });
      }
    } catch (err) {
      toast.error('Could not update wishlist', {
        description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDownloadReceipt(tranId: string) {
    if (downloadingTranId) return;
    setDownloadingTranId(tranId);
    try {
      const res = await api.get<{ success: boolean; data: PaymentReceipt }>(
        `/payments/${tranId}/receipt`,
      );
      downloadInvoicePdf(res.data);
      toast.success('Receipt downloaded', {
        description: `Saved as darul-shifa-invoice-${res.data.tranId}.pdf`,
      });
    } catch (err) {
      toast.error('Could not download receipt', {
        description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setDownloadingTranId(null);
    }
  }

  function handleReviewed(appointment: PatientAppointment, reviewAppointmentId?: string) {
    setReviewedIds((prev) => {
      const next = new Set(prev);
      next.add(appointment._id);
      if (reviewAppointmentId) next.add(reviewAppointmentId);
      return next;
    });
  }

  const activeCount = appointments.filter(
    (item) =>
      item.status === 'Pending' || item.status === 'Confirmed' || item.status === 'In-Progress',
  ).length;
  const completedCount = appointments.filter((item) => item.status === 'Completed').length;
  const totalPaid = payments
    .filter((payment) => payment.status === 'Paid')
    .reduce((sum, payment) => sum + (Number.isFinite(payment.amount) ? payment.amount : 0), 0);

  const stats: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Active bookings',
      value: String(activeCount),
      hint: 'Pending, confirmed or in progress',
      icon: CalendarDays,
    },
    {
      label: 'Completed visits',
      value: String(completedCount),
      hint: 'Leave a review after your visit',
      icon: CircleCheck,
    },
    {
      label: 'Saved doctors',
      value: String(wishlist.length),
      hint: 'Wishlist specialists ready to book',
      icon: Heart,
    },
    {
      label: 'Total paid',
      value: formatBDT(totalPaid),
      hint: 'Stripe payments in BDT',
      icon: Wallet,
    },
  ];

  const tabCounts: Record<TabKey, number> = {
    appointments: appointments.length,
    wishlist: wishlist.length,
    payments: payments.length,
  };
  const tabLoading: Record<TabKey, boolean> = {
    appointments: appointmentsLoading,
    wishlist: wishlistLoading,
    payments: paymentsLoading,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Patient Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Assalamu Alaikum, {firstName}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Track your appointments, prescriptions, saved doctors and Stripe payment receipts in
            one secure place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={refreshAll}
            disabled={anyLoading}
            aria-label="Refresh dashboard data"
            title="Refresh dashboard"
          >
            <RefreshCw
              className={cn('size-4', anyLoading && 'animate-spin')}
              aria-hidden="true"
            />
          </Button>
          <Button asChild>
            <Link href="/doctors">
              <Stethoscope className="size-4" aria-hidden="true" />
              Book a Doctor
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="h-full">
              <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  {anyLoading && appointments.length === 0 && payments.length === 0 ? (
                    <Skeleton className="mt-2 h-7 w-20" />
                  ) : (
                    <p className="mt-1 truncate text-2xl font-bold tracking-tight text-foreground">
                      {stat.value}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {stat.hint}
                  </p>
                </div>
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Patient dashboard sections"
        className="grid grid-cols-3 gap-1 rounded-xl border border-border/70 bg-muted/40 p-1 sm:inline-flex"
      >
        {TABS.map((tab, index) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          const count = tabCounts[tab.key];
          return (
            <button
              key={tab.key}
              id={`tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${tab.key}`}
              tabIndex={active ? 0 : -1}
              onClick={() => handleTabChange(tab.key)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-4',
                active
                  ? 'bg-card text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {tab.label}
              {!tabLoading[tab.key] && count > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                    active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Panels */}
      {activeTab === 'appointments' && (
        <div
          id="panel-appointments"
          role="tabpanel"
          aria-labelledby="tab-appointments"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">My Appointments</h2>
            <p className="text-sm text-muted-foreground">
              Pay for pending bookings, cancel unpaid bookings, and open prescriptions from
              completed visits.
            </p>
          </div>
          <AppointmentList
            appointments={appointments}
            loading={appointmentsLoading}
            error={appointmentsError}
            busyAction={busyAction}
            reviewedIds={reviewedIds}
            onRetry={refreshAll}
            onPay={(appointment) => void handlePay(appointment)}
            onCancelRequest={(appointment) => setCancelTarget(appointment)}
            onViewPrescription={(appointment) => setPrescriptionTarget(appointment)}
            onReview={(appointment) => setReviewTarget(appointment)}
          />
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div id="panel-wishlist" role="tabpanel" aria-labelledby="tab-wishlist" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Saved Doctors</h2>
            <p className="text-sm text-muted-foreground">
              Specialists you bookmarked for follow-up consultations and quick rebooking.
            </p>
          </div>
          <WishlistPanel
            doctors={wishlist}
            loading={wishlistLoading}
            error={wishlistError}
            togglingId={togglingId}
            onToggle={(doctorId) => void handleToggleWishlist(doctorId)}
            onRetry={refreshAll}
          />
        </div>
      )}

      {activeTab === 'payments' && (
        <div
          id="panel-payments"
          role="tabpanel"
          aria-labelledby="tab-payments"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Payment History</h2>
            <p className="text-sm text-muted-foreground">
              All Stripe transactions in Bangladeshi Taka, with PDF receipts that include your
              doctor&apos;s BMDC registration number.
            </p>
          </div>
          <PaymentHistory
            payments={payments}
            appointments={appointments}
            loading={paymentsLoading}
            error={paymentsError}
            downloadingTranId={downloadingTranId}
            onDownload={(tranId) => void handleDownloadReceipt(tranId)}
            onRetry={refreshAll}
          />
        </div>
      )}

      {/* Dialogs */}
      <CancelBookingDialog
        appointment={cancelTarget}
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onConfirm={handleConfirmCancel}
        submitting={cancelTarget !== null && busyAction === `cancel:${cancelTarget._id}`}
      />

      <PrescriptionDialog
        appointment={prescriptionTarget}
        open={prescriptionTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPrescriptionTarget(null);
        }}
      />

      <ReviewDialog
        appointment={reviewTarget}
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null);
        }}
        onReviewed={handleReviewed}
      />
    </div>
  );
}

export function PatientDashboardView() {
  return (
    <RequireAuth roles={['user']}>
      <Suspense fallback={<DashboardSkeleton />}>
        <PatientDashboardContent />
      </Suspense>
    </RequireAuth>
  );
}
