'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { HeartPulse, Loader2 } from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
import { authClient, type Session, type SessionUser } from '@/lib/auth-client';
import { setAuthToken, setTokenProvider } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

/** Dashboard home for each portal role. */
export const DASHBOARD_BY_ROLE: Record<Role, string> = {
  user: '/dashboard/patient',
  operator: '/dashboard/operator',
  admin: '/dashboard/admin',
};

export const ROLE_LABELS: Record<Role, string> = {
  user: 'Patient',
  operator: 'Doctor / Clinic',
  admin: 'Administrator',
};

export function normalizeRole(role: unknown): Role {
  return role === 'operator' || role === 'admin' ? role : 'user';
}

export function dashboardPathForRole(role: unknown): string {
  return DASHBOARD_BY_ROLE[normalizeRole(role)];
}

/**
 * Returns a safe internal path, falling back to `fallback`.
 * Blocks protocol-relative URLs, auth pages and API routes (open-redirect guard).
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!next) return fallback;

  let path = next.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the raw value if it was not URI-encoded.
  }

  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return fallback;
  }

  const pathname = path.split(/[?#]/)[0];
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/api' ||
    pathname.startsWith('/api/')
  ) {
    return fallback;
  }

  return path;
}

/** Safe post-auth redirect target, defaulting to the user's role dashboard. */
export function resolvePostAuthPath(next: string | null | undefined, role: unknown): string {
  return safeNextPath(next, dashboardPathForRole(role));
}

/** Reads `?next=` from the browser address bar (safe during SSR). */
export function readNextParam(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('next');
}

interface AuthContextValue {
  user: SessionUser | null;
  session: Session | null;
  isPending: boolean;
  isRefetching: boolean;
  isAuthenticated: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Client auth boundary for the portal.
 *
 * - Hydrates the Better Auth session from the shared session atom
 *   (`/api/auth/get-session`) on every hard reload.
 * - Registers the JWT provider consumed by `lib/api.ts` so Express requests
 *   always carry a fresh Bearer token from `/api/auth/token`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending, isRefetching, refetch } = authClient.useSession();

  const session = (data ?? null) as Session | null;
  const user = (session?.user ?? null) as SessionUser | null;
  const userId = user?.id ?? null;
  const tokenCache = useRef<{ userId: string; token: string } | null>(null);

  useEffect(() => {
    tokenCache.current = null;

    if (!userId) {
      setTokenProvider(null);
      setAuthToken(null);
      return;
    }

    setTokenProvider(async () => {
      if (tokenCache.current?.userId === userId) {
        return tokenCache.current.token;
      }

      try {
        const result = (await authClient.$fetch<{ token?: string }>('/token', {
          method: 'GET',
        })) as { data?: { token?: string } | null };
        const token = result?.data?.token ?? null;
        if (token) tokenCache.current = { userId, token };
        return token;
      } catch {
        return null;
      }
    });

    return () => {
      setTokenProvider(null);
    };
  }, [userId]);

  const refresh = useCallback(async () => {
    tokenCache.current = null;
    await refetch();
  }, [refetch]);

  const signOut = useCallback(async () => {
    // Disable Better Auth's delayed session signal: it would cancel the manual
    // refetch below and leave stale session data during navigation to /login.
    const result = await authClient.signOut({
      fetchOptions: { disableSignal: true },
    });
    if (result?.error) {
      throw new Error(result.error.message ?? 'Unable to sign out. Please try again.');
    }
    tokenCache.current = null;
    setTokenProvider(null);
    setAuthToken(null);
    await refetch();
  }, [refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isPending,
      isRefetching,
      isAuthenticated: Boolean(user),
      refresh,
      signOut,
    }),
    [user, session, isPending, isRefetching, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return context;
}

/** Branded skeleton shown while the session is being hydrated/redirected. */
export function AuthHydrationScreen({ label }: { label?: string }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-background px-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-20 size-80 rounded-full bg-brand-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-brand-maroon/15 blur-3xl"
      />
      <div className="relative flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
          <HeartPulse className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold tracking-tight">Darul Shifa</p>
          <p className="text-xs text-muted-foreground">Doctor Portal</p>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="relative flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin text-primary" />
        {label ?? 'Checking your session…'}
      </div>

      <div className="relative w-full max-w-sm space-y-2.5" aria-hidden="true">
        <Skeleton className="mx-auto h-3 w-2/3" />
        <Skeleton className="mx-auto h-3 w-1/2" />
        <Skeleton className="mx-auto h-9 w-40 rounded-md" />
      </div>
    </div>
  );
}

/**
 * Reload-safe client guard for private routes.
 *
 * Middleware redirects requests without a session cookie; this guard waits for
 * the hydrated session before rendering anything private. A valid cookie keeps
 * the user on the page across refreshes with zero login-page flicker, while an
 * expired/invalid cookie lands on `/login?next=...`.
 */
export function RequireAuth({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: Role[];
}) {
  const { user, isPending } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [redirecting, setRedirecting] = useState(false);

  const rolesKey = roles?.join(',') ?? '';
  const roleAllowed = !roles || (user ? roles.includes(normalizeRole(user.role)) : false);

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      setRedirecting(true);
      const target =
        pathname || (typeof window !== 'undefined' ? window.location.pathname : '/dashboard');
      const query = typeof window !== 'undefined' ? window.location.search : '';
      router.replace(`/login?next=${encodeURIComponent(`${target}${query}`)}`);
      return;
    }

    if (!roleAllowed) {
      setRedirecting(true);
      router.replace(dashboardPathForRole(user.role));
    }
  }, [isPending, user, roleAllowed, pathname, router]);

  if (isPending) {
    return <AuthHydrationScreen label="Restoring your session…" />;
  }

  if (!user || !roleAllowed || redirecting) {
    return (
      <AuthHydrationScreen
        label={!user ? 'Redirecting to sign in…' : 'Taking you to your dashboard…'}
      />
    );
  }

  return <>{children}</>;
}
