'use client';

import { Suspense, useEffect, useState, type KeyboardEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  Building2,
  ClipboardList,
  LayoutDashboard,
  ReceiptText,
  RefreshCw,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
import { RequireAuth, useAuth } from '@/components/auth/AuthProvider';
import {
  ConfirmActionDialog,
  DepartmentFormDialog,
} from '@/components/dashboard/admin/AdminDialogs';
import { AdminOverviewPanel } from '@/components/dashboard/admin/AdminOverviewPanel';
import { BookingsAdminPanel } from '@/components/dashboard/admin/BookingsAdminPanel';
import { DepartmentsPanel } from '@/components/dashboard/admin/DepartmentsPanel';
import {
  DoctorsVerificationPanel,
  type DoctorStatusFilter,
} from '@/components/dashboard/admin/DoctorsVerificationPanel';
import { TransactionsAdminPanel } from '@/components/dashboard/admin/TransactionsAdminPanel';
import { UsersRolesPanel } from '@/components/dashboard/admin/UsersRolesPanel';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { AdminAnalytics, AdminAnalyticsResponse } from '@/types/analytics';
import type {
  AdminBooking,
  AdminDepartment,
  AdminDoctor,
  AdminItemResponse,
  AdminListResponse,
  AdminTransaction,
  AdminUser,
} from '@/types/admin';

type TabKey = 'overview' | 'doctors' | 'users' | 'departments' | 'bookings' | 'transactions';

const TABS: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'doctors', label: 'Doctor Verification', icon: BadgeCheck },
  { key: 'users', label: 'Users & Roles', icon: Users },
  { key: 'departments', label: 'Departments', icon: Building2 },
  { key: 'bookings', label: 'Bookings', icon: ClipboardList },
  { key: 'transactions', label: 'Transactions', icon: ReceiptText },
];

const ROLE_NAMES: Record<Role, string> = {
  user: 'Patient',
  operator: 'Doctor / Clinic',
  admin: 'Administrator',
};

type ConfirmState =
  | { kind: 'revoke-doctor'; doctor: AdminDoctor }
  | { kind: 'suspend-user'; user: AdminUser }
  | { kind: 'restore-user'; user: AdminUser }
  | { kind: 'role-change'; user: AdminUser; role: Role }
  | { kind: 'delete-department'; department: AdminDepartment };

function tabFromParam(value: string | null): TabKey {
  const match = TABS.find((tab) => tab.key === value);
  return match ? match.key : 'overview';
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function sortDepartments(list: AdminDepartment[]): AdminDepartment[] {
  return list.slice().sort((a, b) => a.name.localeCompare(b.name));
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading admin dashboard">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-80 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

function AdminDashboardContent() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

  const activeTab = tabFromParam(searchParams.get('tab'));

  const [reloadKey, setReloadKey] = useState(0);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [doctorStatus, setDoctorStatus] = useState<DoctorStatusFilter>('all');
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<AdminDepartment | null>(null);

  const activeLoading =
    activeTab === 'overview'
      ? analyticsLoading
      : activeTab === 'doctors'
        ? doctorsLoading
        : activeTab === 'users'
          ? usersLoading
          : activeTab === 'departments'
            ? departmentsLoading
            : activeTab === 'bookings'
              ? bookingsLoading
              : transactionsLoading;

  useEffect(() => {
    const controller = new AbortController();

    // Let AuthProvider register its JWT provider for this commit before calling the API.
    const timer = window.setTimeout(() => {
      const aborted = () => controller.signal.aborted;

      if (activeTab === 'overview') {
        setAnalyticsLoading(true);
        setAnalyticsError(null);
        api
          .get<AdminAnalyticsResponse>('/analytics/admin', { signal: controller.signal })
          .then((res) => {
            if (aborted()) return;
            setAnalytics(
              res.data ?? {
                totalRevenue: 0,
                totalUsers: 0,
                activeAppointments: 0,
                topSpecialties: [],
              },
            );
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setAnalyticsError(
              err instanceof ApiError
                ? err.message
                : 'Unable to load platform analytics right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setAnalyticsLoading(false);
          });
      } else if (activeTab === 'doctors') {
        setDoctorsLoading(true);
        setDoctorsError(null);
        api
          .get<AdminListResponse<AdminDoctor>>(`/admin/doctors?status=${doctorStatus}`, {
            signal: controller.signal,
          })
          .then((res) => {
            if (!aborted()) setDoctors(res.data ?? []);
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setDoctorsError(
              err instanceof ApiError
                ? err.message
                : 'Unable to load doctor verification requests right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setDoctorsLoading(false);
          });
      } else if (activeTab === 'users') {
        setUsersLoading(true);
        setUsersError(null);
        api
          .get<AdminListResponse<AdminUser>>('/admin/users', { signal: controller.signal })
          .then((res) => {
            if (!aborted()) setUsers(res.data ?? []);
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setUsersError(
              err instanceof ApiError ? err.message : 'Unable to load users right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setUsersLoading(false);
          });
      } else if (activeTab === 'departments') {
        setDepartmentsLoading(true);
        setDepartmentsError(null);
        api
          .get<AdminListResponse<AdminDepartment>>('/admin/departments', {
            signal: controller.signal,
          })
          .then((res) => {
            if (!aborted()) setDepartments(res.data ?? []);
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setDepartmentsError(
              err instanceof ApiError ? err.message : 'Unable to load departments right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setDepartmentsLoading(false);
          });
      } else if (activeTab === 'bookings') {
        setBookingsLoading(true);
        setBookingsError(null);
        api
          .get<AdminListResponse<AdminBooking>>('/admin/bookings', { signal: controller.signal })
          .then((res) => {
            if (!aborted()) setBookings(res.data ?? []);
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setBookingsError(
              err instanceof ApiError ? err.message : 'Unable to load bookings right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setBookingsLoading(false);
          });
      } else {
        setTransactionsLoading(true);
        setTransactionsError(null);
        api
          .get<AdminListResponse<AdminTransaction>>('/admin/transactions', {
            signal: controller.signal,
          })
          .then((res) => {
            if (!aborted()) setTransactions(res.data ?? []);
          })
          .catch((err: unknown) => {
            if (aborted() || isAbortError(err)) return;
            setTransactionsError(
              err instanceof ApiError ? err.message : 'Unable to load transactions right now.',
            );
          })
          .finally(() => {
            if (!aborted()) setTransactionsLoading(false);
          });
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeTab, reloadKey, doctorStatus]);

  function refreshActive() {
    setReloadKey((key) => key + 1);
  }

  function handleTabChange(next: TabKey) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'overview') params.delete('tab');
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

  async function handleVerifyDoctor(doctor: AdminDoctor, isVerified: boolean) {
    if (busyAction) return;
    setBusyAction(`doctor:${doctor._id}`);
    try {
      const res = await api.patch<AdminItemResponse<AdminDoctor>>(
        `/admin/doctors/${doctor._id}/verify`,
        { isVerified },
      );
      const updated = res.data;
      setDoctors((prev) => {
        const matchesFilter =
          doctorStatus === 'all' || (doctorStatus === 'verified' ? isVerified : !isVerified);
        if (!matchesFilter) return prev.filter((item) => item._id !== doctor._id);
        return prev.map((item) =>
          item._id === doctor._id ? { ...item, ...(updated ?? {}) } : item,
        );
      });
      setConfirm(null);
      toast.success(isVerified ? 'Doctor verified' : 'Verification revoked', {
        description: isVerified
          ? `${doctor.name} can now publish chamber slots and appear in public doctor search.`
          : `${doctor.name} can no longer publish new chamber slots or appear in public search. Existing bookings stay intact.`,
      });
    } catch (err) {
      toast.error('Verification not updated', {
        description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUserUpdate(
    targetUser: AdminUser,
    changes: { isSuspended?: boolean; role?: Role },
    actionKey: 'suspend' | 'restore' | 'role',
  ) {
    if (busyAction) return;
    setBusyAction(`${actionKey}:${targetUser._id}`);
    try {
      const res = await api.patch<AdminItemResponse<AdminUser>>(
        `/admin/users/${targetUser._id}/status`,
        changes,
      );
      const updated = res.data;
      setUsers((prev) =>
        prev.map((item) =>
          item._id === targetUser._id
            ? {
                ...item,
                ...(updated ?? {}),
                role: changes.role ?? updated?.role ?? item.role,
                isSuspended: changes.isSuspended ?? updated?.isSuspended ?? item.isSuspended,
              }
            : item,
        ),
      );
      setConfirm(null);
      if (changes.role) {
        toast.success('Role updated', {
          description: `${targetUser.name} is now ${ROLE_NAMES[changes.role]}. Their portal menus and API permissions follow the new role after their next sign-in or token refresh.`,
        });
      } else if (changes.isSuspended === true) {
        toast.success('User suspended', {
          description: `${targetUser.name} is blocked from signing in and using authenticated features until restored.`,
        });
      } else {
        toast.success('Access restored', {
          description: `${targetUser.name} can sign in and use Darul Shifa again.`,
        });
      }
    } catch (err) {
      toast.error('User not updated', {
        description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
      });
    } finally {
      setBusyAction(null);
    }
  }

  function handleDepartmentSaved(department: AdminDepartment, created: boolean) {
    if (created) {
      setDepartments((prev) => sortDepartments([...prev, department]));
    } else {
      setDepartments((prev) =>
        sortDepartments(
          prev.map((item) =>
            item._id === department._id ? { ...item, ...department } : item,
          ),
        ),
      );
    }
  }

  async function handleDeleteDepartment(department: AdminDepartment) {
    if (busyAction) return;
    setBusyAction(`department:${department._id}`);
    try {
      await api.delete<{ success: boolean; message?: string }>(
        `/admin/departments/${department._id}`,
      );
      setDepartments((prev) => prev.filter((item) => item._id !== department._id));
      setConfirm(null);
      toast.success('Department deleted', {
        description: `${department.name} has been removed from the department directory.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setDepartments((prev) => prev.filter((item) => item._id !== department._id));
        setConfirm(null);
        toast.error('Department not found', {
          description: 'It was already removed. The department list has been refreshed.',
        });
      } else {
        toast.error('Department not deleted', {
          description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  }

  let confirmTitle = '';
  let confirmDescription = '';
  let confirmLabel = 'Confirm';
  let confirmDestructive = false;
  let confirmHandler: (() => Promise<void>) | null = null;

  if (confirm) {
    switch (confirm.kind) {
      case 'revoke-doctor': {
        const doctor = confirm.doctor;
        confirmTitle = 'Revoke doctor verification?';
        confirmDescription = `${doctor.name} will disappear from public search and cannot publish new chamber slots until verified again. Existing bookings stay intact.`;
        confirmLabel = 'Revoke Verification';
        confirmDestructive = true;
        confirmHandler = () => handleVerifyDoctor(doctor, false);
        break;
      }
      case 'suspend-user': {
        const targetUser = confirm.user;
        confirmTitle = 'Suspend this user?';
        confirmDescription = `${targetUser.name} (${targetUser.email}) will be blocked from signing in and using authenticated features until their access is restored.`;
        confirmLabel = 'Suspend User';
        confirmDestructive = true;
        confirmHandler = () => handleUserUpdate(targetUser, { isSuspended: true }, 'suspend');
        break;
      }
      case 'restore-user': {
        const targetUser = confirm.user;
        confirmTitle = 'Restore user access?';
        confirmDescription = `${targetUser.name} will regain access to sign in and use Darul Shifa.`;
        confirmLabel = 'Restore Access';
        confirmHandler = () => handleUserUpdate(targetUser, { isSuspended: false }, 'restore');
        break;
      }
      case 'role-change': {
        const targetUser = confirm.user;
        const nextRole = confirm.role;
        confirmTitle = "Change this user's role?";
        confirmDescription = `${targetUser.name} will switch from ${ROLE_NAMES[targetUser.role]} to ${ROLE_NAMES[nextRole]}. Their portal menus and API permissions follow the new role after their next sign-in or token refresh.`;
        confirmLabel = `Change to ${ROLE_NAMES[nextRole]}`;
        confirmHandler = () => handleUserUpdate(targetUser, { role: nextRole }, 'role');
        break;
      }
      case 'delete-department': {
        const department = confirm.department;
        confirmTitle = 'Delete this department?';
        confirmDescription = `"${department.name}" will be removed from the public directory and department list. Doctors already tagged with it keep the label on their profile.`;
        confirmLabel = 'Delete Department';
        confirmDestructive = true;
        confirmHandler = () => handleDeleteDepartment(department);
        break;
      }
    }
  }

  function openAddDepartment() {
    setEditingDepartment(null);
    setDeptDialogOpen(true);
  }

  function openEditDepartment(department: AdminDepartment) {
    setEditingDepartment(department);
    setDeptDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Platform Administration
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Verify doctors, manage users and departments, and monitor bookings, transactions and
            global platform analytics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={refreshActive}
            disabled={activeLoading}
            aria-label="Refresh current admin section"
            title="Refresh section"
          >
            <RefreshCw
              className={cn('size-4', activeLoading && 'animate-spin')}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin dashboard sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/40 p-1"
      >
        {TABS.map((tab, index) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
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
                'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active
                  ? 'bg-card text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Global Analytics</h2>
            <p className="text-sm text-muted-foreground">
              Live platform revenue, registered users, active appointments and the specialties
              seeing the most consultations.
            </p>
          </div>
          <AdminOverviewPanel
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRetry={refreshActive}
          />
        </div>
      )}

      {/* Doctor verification */}
      {activeTab === 'doctors' && (
        <div id="panel-doctors" role="tabpanel" aria-labelledby="tab-doctors" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Doctor Verification</h2>
            <p className="text-sm text-muted-foreground">
              Review BMDC registration numbers and uploaded license documents before approving
              doctors to publish chamber slots.
            </p>
          </div>
          <DoctorsVerificationPanel
            doctors={doctors}
            loading={doctorsLoading}
            error={doctorsError}
            statusFilter={doctorStatus}
            busyId={busyAction ? busyAction.split(':')[1] ?? null : null}
            onStatusFilterChange={setDoctorStatus}
            onRetry={refreshActive}
            onVerify={(doctor, isVerified) => void handleVerifyDoctor(doctor, isVerified)}
            onRequestRevoke={(doctor) => setConfirm({ kind: 'revoke-doctor', doctor })}
          />
        </div>
      )}

      {/* Users & roles */}
      {activeTab === 'users' && (
        <div id="panel-users" role="tabpanel" aria-labelledby="tab-users" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Users &amp; Roles</h2>
            <p className="text-sm text-muted-foreground">
              Search patient, doctor and admin accounts, adjust portal roles, and suspend or
              restore access.
            </p>
          </div>
          <UsersRolesPanel
            users={users}
            loading={usersLoading}
            error={usersError}
            currentUserId={user?.id}
            busyAction={busyAction}
            onRetry={refreshActive}
            onRequestSuspend={(targetUser) => setConfirm({ kind: 'suspend-user', user: targetUser })}
            onRequestRestore={(targetUser) => setConfirm({ kind: 'restore-user', user: targetUser })}
            onRequestRoleChange={(targetUser, role) =>
              setConfirm({ kind: 'role-change', user: targetUser, role })
            }
          />
        </div>
      )}

      {/* Departments */}
      {activeTab === 'departments' && (
        <div
          id="panel-departments"
          role="tabpanel"
          aria-labelledby="tab-departments"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Departments</h2>
            <p className="text-sm text-muted-foreground">
              Create, rename, deactivate or remove the clinical departments shown across Darul
              Shifa.
            </p>
          </div>
          <DepartmentsPanel
            departments={departments}
            loading={departmentsLoading}
            error={departmentsError}
            onRetry={refreshActive}
            onAdd={openAddDepartment}
            onEdit={openEditDepartment}
            onRequestDelete={(department) => setConfirm({ kind: 'delete-department', department })}
          />
        </div>
      )}

      {/* Bookings */}
      {activeTab === 'bookings' && (
        <div
          id="panel-bookings"
          role="tabpanel"
          aria-labelledby="tab-bookings"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">All Bookings</h2>
            <p className="text-sm text-muted-foreground">
              Every appointment across the platform with patient, doctor, schedule and payment
              status.
            </p>
          </div>
          <BookingsAdminPanel
            bookings={bookings}
            loading={bookingsLoading}
            error={bookingsError}
            onRetry={refreshActive}
          />
        </div>
      )}

      {/* Transactions */}
      {activeTab === 'transactions' && (
        <div
          id="panel-transactions"
          role="tabpanel"
          aria-labelledby="tab-transactions"
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Stripe payment records in BDT with patient and doctor references for reconciliation.
            </p>
          </div>
          <TransactionsAdminPanel
            transactions={transactions}
            loading={transactionsLoading}
            error={transactionsError}
            onRetry={refreshActive}
          />
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmActionDialog
        open={confirm !== null && confirmHandler !== null}
        onOpenChange={(open) => {
          if (!open && !busyAction) setConfirm(null);
        }}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        destructive={confirmDestructive}
        busy={busyAction !== null}
        onConfirm={() => {
          if (confirmHandler) return confirmHandler();
        }}
      />

      {/* Department create/edit dialog */}
      <DepartmentFormDialog
        open={deptDialogOpen}
        onOpenChange={(open) => {
          setDeptDialogOpen(open);
          if (!open) setEditingDepartment(null);
        }}
        department={editingDepartment}
        onSaved={handleDepartmentSaved}
      />
    </div>
  );
}

export function AdminDashboardView() {
  return (
    <RequireAuth roles={['admin']}>
      <Suspense fallback={<DashboardSkeleton />}>
        <AdminDashboardContent />
      </Suspense>
    </RequireAuth>
  );
}
