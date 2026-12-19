'use client';

import { Suspense, useEffect, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart3,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  RefreshCw,
  Stethoscope,
  TriangleExclamationPoint,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { RequireAuth, useAuth } from '@/components/auth/AuthProvider';
import { AnalyticsPanel } from '@/components/dashboard/operator/AnalyticsPanel';
import { PrescriptionNotesDialog } from '@/components/dashboard/operator/OperatorDialogs';
import { PatientQueue } from '@/components/dashboard/operator/PatientQueue';
import { SlotManager } from '@/components/dashboard/operator/SlotManager';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type {
  OperatorAnalytics,
  OperatorAnalyticsResponse,
} from '@/types/analytics';
import type {
  OperatorAppointment,
  OperatorAppointmentListResponse,
  OperatorAttendanceValue,
  OperatorSlot,
  OperatorStatusTarget,
  SlotListResponse,
} from '@/types/operator';

type TabKey = 'queue' | 'slots' | 'analytics';

const TABS: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: 'queue', label: 'Patient Queue', icon: Users },
  { key: 'slots', label: 'Chamber Slots', icon: CalendarClock },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const STATUS_TOAST: Record<
  OperatorStatusTarget,
  { title: string; buildDescription: (name: string) => string }
> = {
  Confirmed: {
    title: 'Appointment confirmed',
    buildDescription: (name) =>
      `${name} is confirmed. The updated status is now visible in the patient dashboard.`,
  },
  'In-Progress': {
    title: 'Consultation started',
    buildDescription: (name) =>
      `The visit with ${name} is now in progress. Mark attendance and add prescription notes when ready.`,
  },
  Completed: {
    title: 'Visit completed',
    buildDescription: (name) =>
      `${name}'s visit is completed. Add or update the prescription so the patient can view it.`,
  },
};

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function tabFromParam(value: string | null): TabKey {
  if (value === 'slots') return 'slots';
  if (value === 'analytics') return 'analytics';
  return 'queue';
}

function sortSlots(slots: OperatorSlot[]): OperatorSlot[] {
  return slots
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
}

/** Merge a PATCH response (no populated patient) into the queue row. */
function mergeAppointment(
  current: OperatorAppointment,
  updated: Partial<OperatorAppointment>,
): OperatorAppointment {
  return { ...current, ...updated, patient: current.patient };
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading doctor dashboard">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-80 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-xl sm:w-80" />
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-44 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function OperatorDashboardContent() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

  const activeTab = tabFromParam(searchParams.get('tab'));

  const [reloadKey, setReloadKey] = useState(0);

  const [slots, setSlots] = useState<OperatorSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<OperatorAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [prescriptionTarget, setPrescriptionTarget] = useState<OperatorAppointment | null>(null);

  const anyLoading = slotsLoading || appointmentsLoading || analyticsLoading;
  const isVerified = (user as { isVerified?: boolean } | null)?.isVerified !== false;

  useEffect(() => {
    const controller = new AbortController();

    // Let AuthProvider register its JWT provider for this commit before calling the API.
    const timer = window.setTimeout(() => {
      setSlotsLoading(true);
      setSlotsError(null);
      api
        .get<SlotListResponse>('/slots/my', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setSlots(sortSlots(res.data ?? []));
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setSlotsError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load your chamber slots right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setSlotsLoading(false);
        });

      setAppointmentsLoading(true);
      setAppointmentsError(null);
      api
        .get<OperatorAppointmentListResponse>('/appointments/my', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setAppointments(res.data ?? []);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setAppointmentsError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load your patient queue right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setAppointmentsLoading(false);
        });

      setAnalyticsLoading(true);
      setAnalyticsError(null);
      api
        .get<OperatorAnalyticsResponse>('/analytics/operator', { signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) {
            setAnalytics(
              res.data ?? {
                totalRevenue: 0,
                totalConsultations: 0,
                avgRating: 0,
                reviewCount: 0,
                monthlyVolume: [],
              },
            );
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || isAbortError(err)) return;
          setAnalyticsError(
            err instanceof ApiError ? err.message : 'Unable to load your analytics right now.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setAnalyticsLoading(false);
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
    if (next === 'queue') params.delete('tab');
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

  async function handleStatusChange(
    appointment: OperatorAppointment,
    next: OperatorStatusTarget,
  ) {
    if (busyAction) return;
    setBusyAction(`status:${appointment._id}:${next}`);
    try {
      const res = await api.patch<{ success: boolean; data: OperatorAppointment }>(
        `/appointments/${appointment._id}/status`,
        { status: next },
      );
      const updated = res.data ?? {};
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === appointment._id
            ? mergeAppointment(item, { ...updated, status: next })
            : item,
        ),
      );
      const patientName = appointment.patient?.name ?? 'Patient';
      const toastConfig = STATUS_TOAST[next];
      toast.success(toastConfig.title, {
        description: toastConfig.buildDescription(patientName),
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error('Status could not be updated', { description: err.message });
        refreshAll();
      } else if (err instanceof ApiError && err.status === 403) {
        toast.error('Not allowed', { description: err.message });
      } else {
        toast.error('Status not updated', {
          description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAttendance(
    appointment: OperatorAppointment,
    attendance: OperatorAttendanceValue,
  ) {
    if (busyAction || appointment.attendance === attendance) return;
    setBusyAction(`attendance:${appointment._id}:${attendance}`);
    try {
      const res = await api.patch<{ success: boolean; data: OperatorAppointment }>(
        `/appointments/${appointment._id}/attendance`,
        { attendance },
      );
      const updated = res.data ?? {};
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === appointment._id
            ? mergeAppointment(item, { ...updated, attendance })
            : item,
        ),
      );
      const patientName = appointment.patient?.name ?? 'Patient';
      toast.success(
        attendance === 'Present' ? 'Attendance marked Present' : 'Attendance marked No-Show',
        {
          description:
            attendance === 'Present'
              ? `${patientName} was marked present for this consultation.`
              : `${patientName} was marked as a no-show.`,
        },
      );
    } catch (err) {
      toast.error('Attendance not updated', {
        description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
      if (err instanceof ApiError && err.status === 409) refreshAll();
    } finally {
      setBusyAction(null);
    }
  }

  function handlePrescriptionSaved(updated: OperatorAppointment) {
    if (!updated?._id) return;
    setAppointments((prev) =>
      prev.map((item) => (item._id === updated._id ? mergeAppointment(item, updated) : item)),
    );
  }

  function handleSlotCreated(slot: OperatorSlot) {
    setSlots((prev) => sortSlots([...prev, slot]));
  }

  function handleSlotUpdated(slot: OperatorSlot) {
    setSlots((prev) =>
      sortSlots(prev.map((item) => (item._id === slot._id ? slot : item))),
    );
  }

  function handleSlotDeleted(slotId: string) {
    setSlots((prev) => prev.filter((item) => item._id !== slotId));
  }

  const activeQueue = appointments.filter(
    (item) =>
      item.status === 'Pending' || item.status === 'Confirmed' || item.status === 'In-Progress',
  ).length;
  const pendingConfirmation = appointments.filter((item) => item.status === 'Pending').length;
  const availableSlots = slots.filter((slot) => slot.status === 'available').length;
  const bookedSlots = slots.filter((slot) => slot.status === 'booked').length;

  const stats: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    loading: boolean;
  }> = [
    {
      label: 'Active patients',
      value: String(activeQueue),
      hint: 'Pending, confirmed or in consultation',
      icon: Users,
      loading: appointmentsLoading && appointments.length === 0,
    },
    {
      label: 'Awaiting confirmation',
      value: String(pendingConfirmation),
      hint: 'Pending bookings to review',
      icon: ClipboardList,
      loading: appointmentsLoading && appointments.length === 0,
    },
    {
      label: 'Available slots',
      value: String(availableSlots),
      hint: 'Open chamber times patients can book',
      icon: CalendarClock,
      loading: slotsLoading && slots.length === 0,
    },
    {
      label: 'Booked slots',
      value: String(bookedSlots),
      hint: 'Confirmed chamber appointments',
      icon: CalendarCheck2,
      loading: slotsLoading && slots.length === 0,
    },
  ];

  const tabCounts: Record<TabKey, number> = {
    queue: appointments.length,
    slots: slots.length,
    analytics: 0,
  };
  const tabLoading: Record<TabKey, boolean> = {
    queue: appointmentsLoading,
    slots: slotsLoading,
    analytics: analyticsLoading,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Doctor Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome, {user?.name ?? 'Doctor'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Publish chamber slots, confirm bookings, mark attendance and record prescriptions for
            your patients.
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
          {user?.id && (
            <Button asChild variant="outline">
              <Link href={`/doctors/${user.id}`}>
                <Stethoscope className="size-4" aria-hidden="true" />
                View Public Profile
              </Link>
            </Button>
          )}
        </div>
      </div>

      {!isVerified && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
        >
          <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Account pending verification.</span> An admin must
            verify your BMDC registration and license document before you can publish chamber
            slots. Your patient queue remains available.
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="h-full">
              <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  {stat.loading ? (
                    <Skeleton className="mt-2 h-7 w-16" />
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
        aria-label="Doctor dashboard sections"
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
              {tab.key !== 'analytics' && !tabLoading[tab.key] && count > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold',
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
      {activeTab === 'queue' && (
        <div
          id="panel-queue"
          role="tabpanel"
          aria-labelledby="tab-queue"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Patient Queue</h2>
            <p className="text-sm text-muted-foreground">
              Confirm pending bookings, start and complete consultations, mark Present or No-Show,
              and save prescriptions for your patients.
            </p>
          </div>
          <PatientQueue
            appointments={appointments}
            loading={appointmentsLoading}
            error={appointmentsError}
            busyAction={busyAction}
            onRetry={refreshAll}
            onStatusChange={(appointment, next) => void handleStatusChange(appointment, next)}
            onAttendance={(appointment, value) => void handleAttendance(appointment, value)}
            onPrescription={(appointment) => setPrescriptionTarget(appointment)}
          />
        </div>
      )}

      {activeTab === 'slots' && (
        <div
          id="panel-slots"
          role="tabpanel"
          aria-labelledby="tab-slots"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Chamber Slots</h2>
            <p className="text-sm text-muted-foreground">
              Publish available times in BDT, adjust unbooked slots and remove chamber times you no
              longer offer. Overlapping time ranges are blocked automatically.
            </p>
          </div>
          <SlotManager
            slots={slots}
            loading={slotsLoading}
            error={slotsError}
            readOnly={!isVerified}
            onRetry={refreshAll}
            onSlotCreated={handleSlotCreated}
            onSlotUpdated={handleSlotUpdated}
            onSlotDeleted={handleSlotDeleted}
          />
        </div>
      )}

      {activeTab === 'analytics' && (
        <div
          id="panel-analytics"
          role="tabpanel"
          aria-labelledby="tab-analytics"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Practice Analytics</h2>
            <p className="text-sm text-muted-foreground">
              Track your consultation revenue, monthly visit volume and patient rating from real
              completed visits.
            </p>
          </div>
          <AnalyticsPanel
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRetry={refreshAll}
          />
        </div>
      )}

      {/* Prescription modal */}
      <PrescriptionNotesDialog
        appointment={prescriptionTarget}
        doctorName={user?.name}
        open={prescriptionTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPrescriptionTarget(null);
        }}
        onSaved={handlePrescriptionSaved}
      />
    </div>
  );
}

export function OperatorDashboardView() {
  return (
    <RequireAuth roles={['operator']}>
      <Suspense fallback={<DashboardSkeleton />}>
        <OperatorDashboardContent />
      </Suspense>
    </RequireAuth>
  );
}
