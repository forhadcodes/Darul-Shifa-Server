'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  HeartPulse,
  Home,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Stethoscope,
  Sun,
  UserPlus,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/app/providers';
import {
  DASHBOARD_BY_ROLE,
  ROLE_LABELS,
  dashboardPathForRole,
  normalizeRole,
  useAuth,
} from '@/components/auth/AuthProvider';
import { cn } from '@/lib/utils';

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const NAV_LINKS: NavItem[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Find Specialists', href: '/doctors', icon: Stethoscope },
  { label: 'Clinics & Departments', href: '/clinics', icon: ClipboardList },
  { label: 'How It Works', href: '/how-it-works', icon: HeartPulse },
  { label: 'AI Health Assistant', href: '/ai-assistant', icon: Sparkles },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initialsFor(name: string | null | undefined): string {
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

function appointmentLinkForRole(role: Role): { label: string; href: string } {
  if (role === 'operator') {
    return { label: 'Schedule Queue', href: DASHBOARD_BY_ROLE.operator };
  }
  if (role === 'admin') {
    return { label: 'All Bookings', href: DASHBOARD_BY_ROLE.admin };
  }
  return { label: 'My Appointments', href: DASHBOARD_BY_ROLE.user };
}

function roleBadgeVariant(role: Role): 'secondary' | 'accent' | 'muted' {
  if (role === 'admin') return 'accent';
  if (role === 'operator') return 'secondary';
  return 'muted';
}

function UserAvatar({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials = initialsFor(name);
  const showImage = Boolean(image) && !failed;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary/10 text-xs font-semibold text-primary',
        className,
      )}
    >
      {showImage ? (
        // Auth avatars may live on any OAuth/ImgBB host; plain img avoids next/image domain config.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image ?? ''}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : initials ? (
        initials
      ) : (
        <UserRound className="size-4" />
      )}
    </span>
  );
}

function BrandLink({ onClick, priority = false }: { onClick?: () => void; priority?: boolean }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="group flex shrink-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      aria-label="Darul Shifa Doctor Portal home"
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center">
        <Image
          src="/images/Logo.jpg"
          alt="Darul Shifa Doctor Portal logo"
          width={40}
          height={40}
          priority={priority}
          className="size-10 rounded-xl object-cover shadow-soft ring-1 ring-primary/15 transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
          <HeartPulse className="size-3" aria-hidden="true" />
        </span>
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-foreground">
          Darul Shifa
        </span>
        <span className="block text-[11px] font-medium text-muted-foreground">
          Doctor Portal
        </span>
      </span>
    </Link>
  );
}

function ThemeToggleButton() {
  const { toggleTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label="Toggle light and dark theme"
      title="Toggle light/dark theme"
    >
      <Sun className="hidden size-4 dark:block" aria-hidden="true" />
      <Moon className="size-4 dark:hidden" aria-hidden="true" />
    </Button>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user, isPending, signOut } = useAuth();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const role = normalizeRole(user?.role);
  const dashboardHref = useMemo(() => dashboardPathForRole(role), [role]);
  const appointments = useMemo(() => appointmentLinkForRole(role), [role]);
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/login/') ||
    pathname.startsWith('/register/');

  useEffect(() => {
    setAccountMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    setAccountMenuOpen(false);
    setMobileOpen(false);

    try {
      await signOut();
      toast.success('Logged out', {
        description: 'You have been securely signed out of Darul Shifa.',
      });
      router.replace('/login');
    } catch (error) {
      toast.error('Unable to log out', {
        description:
          error instanceof Error
            ? error.message
            : 'Please check your connection and try again.',
      });
    } finally {
      setSigningOut(false);
    }
  }

  if (isAuthPage) {
    return null;
  }

  return (
    <header
      aria-label="Site header"
      className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70"
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLink priority />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 xl:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors xl:px-3 xl:text-sm',
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggleButton />

          {isPending ? (
            <Skeleton className="hidden h-9 w-28 rounded-md sm:block" />
          ) : user ? (
            <div ref={accountMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-controls="account-menu"
                aria-label={`Account menu for ${user.name}`}
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 py-1 pr-2 pl-1.5 text-left shadow-xs transition-colors outline-none hover:bg-muted/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <UserAvatar name={user.name} image={user.image} />
                <span className="hidden min-w-0 flex-col leading-tight md:flex">
                  <span className="max-w-28 truncate text-xs font-semibold text-foreground">
                    {user.name}
                  </span>
                  <Badge
                    variant={roleBadgeVariant(role)}
                    className="mt-0.5 h-4 w-fit px-1.5 py-0 text-[10px]"
                  >
                    {ROLE_LABELS[role]}
                  </Badge>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                    accountMenuOpen && 'rotate-180',
                  )}
                />
              </button>

              {accountMenuOpen ? (
                <div
                  id="account-menu"
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-border/80 bg-popover p-1.5 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95"
                >
                  <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-2.5 py-2">
                    <UserAvatar name={user.name} image={user.image} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      <Badge
                        variant={roleBadgeVariant(role)}
                        className="mt-1 h-4 px-1.5 py-0 text-[10px]"
                      >
                        {ROLE_LABELS[role]}
                      </Badge>
                    </div>
                  </div>

                  <div className="my-1.5 h-px bg-border/70" />

                  <Link
                    role="menuitem"
                    href={dashboardHref}
                    prefetch={false}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors outline-none hover:bg-primary/10 hover:text-primary focus-visible:bg-primary/10 focus-visible:text-primary"
                  >
                    <LayoutDashboard className="size-4 text-primary" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <Link
                    role="menuitem"
                    href={appointments.href}
                    prefetch={false}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors outline-none hover:bg-primary/10 hover:text-primary focus-visible:bg-primary/10 focus-visible:text-primary"
                  >
                    <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                    {appointments.label}
                  </Link>
                  <Link
                    role="menuitem"
                    href="/profile"
                    prefetch={false}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors outline-none hover:bg-primary/10 hover:text-primary focus-visible:bg-primary/10 focus-visible:text-primary"
                  >
                    <UserRound className="size-4 text-primary" aria-hidden="true" />
                    Profile Settings
                  </Link>

                  <div className="my-1.5 h-px bg-border/70" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-destructive transition-colors outline-none hover:bg-destructive/10 focus-visible:bg-destructive/10 disabled:pointer-events-none disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="size-4" aria-hidden="true" />
                    )}
                    {signingOut ? 'Logging out…' : 'Logout'}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link href="/login" prefetch={false}>
                  <LogIn aria-hidden="true" />
                  Login
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register" prefetch={false}>
                  <UserPlus aria-hidden="true" />
                  Register
                </Link>
              </Button>
            </div>
          )}

          <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="xl:hidden"
                aria-label="Open navigation menu"
                title="Open navigation menu"
              >
                <Menu className="size-4" aria-hidden="true" />
              </Button>
            </DialogTrigger>
            <DialogContent className="inset-y-0 right-0 left-auto h-dvh w-[min(22rem,calc(100vw-2.5rem))] max-w-none translate-x-0 translate-y-0 grid-rows-[auto_1fr_auto] content-start gap-0 overflow-y-auto rounded-none rounded-l-2xl border-y-0 border-r-0 border-l bg-background p-0 shadow-2xl sm:max-w-none">
              <DialogTitle className="sr-only">Site navigation</DialogTitle>
              <DialogDescription className="sr-only">
                Browse Darul Shifa pages and manage your account.
              </DialogDescription>

              <div className="border-b border-border/70 px-5 py-4 pr-12">
                <BrandLink onClick={() => setMobileOpen(false)} />
              </div>

              <div className="flex-1 px-4 py-4">
                <nav aria-label="Mobile primary navigation" className="grid gap-1">
                  {NAV_LINKS.map((item) => {
                    const active = isActivePath(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={false}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="my-4 h-px bg-border/70" />

                {isPending ? (
                  <div className="space-y-2">
                    <Skeleton className="h-14 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-lg" />
                    <Skeleton className="h-9 w-full rounded-lg" />
                  </div>
                ) : user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
                      <UserAvatar name={user.name} image={user.image} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <Badge
                        variant={roleBadgeVariant(role)}
                        className="shrink-0 text-[10px]"
                      >
                        {ROLE_LABELS[role]}
                      </Badge>
                    </div>

                    <div className="grid gap-1">
                      <Link
                        href={dashboardHref}
                        prefetch={false}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                      >
                        <LayoutDashboard className="size-4 text-primary" aria-hidden="true" />
                        Dashboard
                      </Link>
                      <Link
                        href={appointments.href}
                        prefetch={false}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                      >
                        <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                        {appointments.label}
                      </Link>
                      <Link
                        href="/profile"
                        prefetch={false}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                      >
                        <UserRound className="size-4 text-primary" aria-hidden="true" />
                        Profile Settings
                      </Link>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => void handleLogout()}
                      disabled={signingOut}
                    >
                      {signingOut ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <LogOut className="size-4" aria-hidden="true" />
                      )}
                      {signingOut ? 'Logging out…' : 'Logout'}
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/login" prefetch={false} onClick={() => setMobileOpen(false)}>
                        <LogIn aria-hidden="true" />
                        Login
                      </Link>
                    </Button>
                    <Button asChild className="w-full">
                      <Link href="/register" prefetch={false} onClick={() => setMobileOpen(false)}>
                        <UserPlus aria-hidden="true" />
                        Register
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
