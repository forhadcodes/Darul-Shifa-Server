'use client';

import { Suspense, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Heart,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  ReceiptText,
  Sparkles,
  Stethoscope,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
import {
  ROLE_LABELS,
  dashboardPathForRole,
  normalizeRole,
  useAuth,
} from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/utils';

interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** When set, the link is highlighted only for this `?tab=` on `tabPath`. */
  tab?: string;
  tabPath?: string;
}

const PORTAL_TITLES: Record<Role, string> = {
  user: 'Patient Portal',
  operator: 'Doctor Portal',
  admin: 'Admin Console',
};

function portalTitleForRole(role: Role): string {
  return PORTAL_TITLES[role] ?? 'Portal';
}

function navItemsForRole(role: Role): DashboardNavItem[] {
  const home: DashboardNavItem = {
    label: 'Dashboard',
    href: dashboardPathForRole(role),
    icon: LayoutDashboard,
  };
  const findDoctors: DashboardNavItem = {
    label: 'Find Doctors',
    href: '/doctors',
    icon: Stethoscope,
  };
  const profile: DashboardNavItem = { label: 'Profile', href: '/profile', icon: UserRound };

  if (role === 'user') {
    return [
      home,
      findDoctors,
      { label: 'AI Assistant', href: '/ai-assistant', icon: Sparkles },
      {
        label: 'Wishlist',
        href: '/dashboard/patient?tab=wishlist',
        icon: Heart,
        tab: 'wishlist',
        tabPath: '/dashboard/patient',
      },
      {
        label: 'Payments',
        href: '/dashboard/patient?tab=payments',
        icon: CreditCard,
        tab: 'payments',
        tabPath: '/dashboard/patient',
      },
      profile,
    ];
  }

  if (role === 'operator') {
    return [
      home,
      {
        label: 'My Slots',
        href: '/dashboard/operator?tab=slots',
        icon: CalendarClock,
        tab: 'slots',
        tabPath: '/dashboard/operator',
      },
      {
        label: 'Analytics',
        href: '/dashboard/operator?tab=analytics',
        icon: BarChart3,
        tab: 'analytics',
        tabPath: '/dashboard/operator',
      },
      findDoctors,
      profile,
    ];
  }

  if (role === 'admin') {
    return [
      { ...home, label: 'Overview' },
      {
        label: 'Doctor Verification',
        href: '/dashboard/admin?tab=doctors',
        icon: BadgeCheck,
        tab: 'doctors',
        tabPath: '/dashboard/admin',
      },
      {
        label: 'Users & Roles',
        href: '/dashboard/admin?tab=users',
        icon: Users,
        tab: 'users',
        tabPath: '/dashboard/admin',
      },
      {
        label: 'Departments',
        href: '/dashboard/admin?tab=departments',
        icon: Building2,
        tab: 'departments',
        tabPath: '/dashboard/admin',
      },
      {
        label: 'Bookings',
        href: '/dashboard/admin?tab=bookings',
        icon: ClipboardList,
        tab: 'bookings',
        tabPath: '/dashboard/admin',
      },
      {
        label: 'Transactions',
        href: '/dashboard/admin?tab=transactions',
        icon: ReceiptText,
        tab: 'transactions',
        tabPath: '/dashboard/admin',
      },
      profile,
    ];
  }

  return [home, findDoctors, profile];
}

/** Dashboard home tabs that should not keep the home link highlighted. */
const TABBED_DASHBOARDS: Record<string, string[]> = {
  '/dashboard/patient': ['wishlist', 'payments'],
  '/dashboard/operator': ['slots', 'analytics'],
  '/dashboard/admin': ['doctors', 'users', 'departments', 'bookings', 'transactions'],
};

function initialsFor(name?: string | null): string {
  const parts = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function isNavActive(item: DashboardNavItem, pathname: string, tab: string | null): boolean {
  const path = item.href.split('?')[0];

  if (item.tab && item.tabPath) {
    return pathname === item.tabPath && tab === item.tab;
  }

  // Role dashboard home is inactive while one of its tab links is selected.
  const tabbedTabs = TABBED_DASHBOARDS[path];
  if (tabbedTabs) {
    return pathname === path && !tabbedTabs.includes(tab ?? '');
  }

  if (path === '/doctors') {
    return pathname === '/doctors' || pathname.startsWith('/doctors/');
  }

  return pathname === path || pathname.startsWith(`${path}/`);
}

function SidebarContent() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const role = normalizeRole(user?.role);
  const tab = searchParams.get('tab');
  const navItems = navItemsForRole(role);
  const roleLabel = ROLE_LABELS[role] ?? 'Patient';
  const avatarUrl = user?.image ?? null;
  const initials = initialsFor(user?.name ?? '');

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      toast.success('Signed out', {
        description: 'You have been securely signed out of your account.',
      });
      router.replace('/login');
    } catch (err) {
      toast.error('Could not sign out', {
        description: err instanceof Error ? err.message : 'Please try again in a moment.',
      });
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
      <div className="flex items-center gap-2.5">
        <span className="relative flex size-10 shrink-0 items-center justify-center">
          <Image
            src="/images/Logo.jpg"
            alt="Darul Shifa Doctor Portal logo"
            width={40}
            height={40}
            className="size-10 rounded-xl object-cover ring-1 ring-primary/15"
          />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-bold tracking-tight text-foreground">Darul Shifa</p>
          <p className="truncate text-[11px] font-medium text-muted-foreground">
            {portalTitleForRole(role)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/35 p-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary/10 text-xs font-bold text-primary"
        >
          {avatarUrl ? (
            // Auth avatars may be hosted on any OAuth/ImgBB domain.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="size-full object-cover" />
          ) : initials ? (
            initials
          ) : (
            <UserRound className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {user?.name ?? 'Signed-in user'}
          </p>
          <p className="truncate text-xs text-muted-foreground">{user?.email ?? ''}</p>
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Signed in as
        </span>
        <Badge variant={role === 'admin' ? 'accent' : 'secondary'}>{roleLabel}</Badge>
      </div>

      <nav aria-label="Dashboard navigation" className="grid grid-cols-2 gap-1 lg:grid-cols-1">
        {navItems.map((item) => {
          const active = isNavActive(item, pathname, tab);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-2 gap-1 border-t border-border/70 pt-3 lg:grid-cols-1">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Home className="size-4 shrink-0" aria-hidden="true" />
          Back to Website
        </Link>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
          )}
          {signingOut ? 'Signing out…' : 'Sign Out'}
        </button>
      </div>
    </div>
  );
}

const SIDEBAR_FALLBACK = (
  <div className="h-96 rounded-2xl border border-border/70 bg-card" aria-hidden="true" />
);

/** Role-aware dashboard shell: sticky sidebar on desktop, stacked card on mobile. */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <Suspense fallback={SIDEBAR_FALLBACK}>
              <SidebarContent />
            </Suspense>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="lg:hidden">
            <Suspense fallback={SIDEBAR_FALLBACK}>
              <SidebarContent />
            </Suspense>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
