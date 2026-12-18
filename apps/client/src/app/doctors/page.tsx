'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';
import type { Paginated } from '@darul-shifa/shared';
import { useAuth } from '@/components/auth/AuthProvider';
import { DoctorCard } from '@/components/doctors/DoctorCard';
import {
  DoctorsFilters,
  type DoctorFilterState,
} from '@/components/doctors/Filters';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import type { DoctorSummary } from '@/types/doctor';

const PAGE_LIMIT = 9;

const DEFAULT_DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Dermatology',
  'Orthopedics',
  'General Medicine',
];

const EMPTY_FILTERS: DoctorFilterState = {
  q: '',
  department: '',
  location: '',
  minFee: '',
  maxFee: '',
  sort: 'rating',
};

function parseSort(raw: string | null): DoctorFilterState['sort'] {
  if (raw === 'fee_asc' || raw === 'fee_desc' || raw === 'rating') return raw;
  return 'rating';
}

function filtersFromSearchParams(params: URLSearchParams): {
  filters: DoctorFilterState;
  page: number;
} {
  const rawPage = Number(params.get('page') ?? '1');
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

  return {
    filters: {
      q: params.get('q') ?? '',
      department: params.get('department') ?? '',
      location: params.get('location') ?? '',
      minFee: params.get('minFee') ?? '',
      maxFee: params.get('maxFee') ?? '',
      sort: parseSort(params.get('sort')),
    },
    page,
  };
}

function toSearchParams(filters: DoctorFilterState, page: number): URLSearchParams {
  const next = new URLSearchParams();
  if (filters.q.trim()) next.set('q', filters.q.trim());
  if (filters.department.trim()) next.set('department', filters.department.trim());
  if (filters.location.trim()) next.set('location', filters.location.trim());
  if (filters.minFee.trim()) next.set('minFee', filters.minFee.trim());
  if (filters.maxFee.trim()) next.set('maxFee', filters.maxFee.trim());
  if (filters.sort !== 'rating') next.set('sort', filters.sort);
  if (page > 1) next.set('page', String(page));
  return next;
}

function DoctorCatalogSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Card key={idx} className="h-full">
          <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
            <Skeleton className="size-14 shrink-0 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 space-y-2.5">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </CardContent>
          <CardFooter className="justify-between border-t border-border/60 pt-4">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-9 w-32 rounded-md" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

function DoctorsCatalogContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();

  const urlState = useMemo(
    () => filtersFromSearchParams(searchParams),
    [searchParams],
  );

  const [draft, setDraft] = useState<DoctorFilterState>(urlState.filters);
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [result, setResult] = useState<Paginated<DoctorSummary>>({
    data: [],
    total: 0,
    page: urlState.page,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Sync draft inputs whenever browser URL params change (e.g. Back/Forward or nav links).
  useEffect(() => {
    setDraft(urlState.filters);
  }, [urlState.filters]);

  // Seed initial wishlist from session user if present.
  useEffect(() => {
    const raw = (user as { wishlist?: unknown } | null)?.wishlist;
    if (Array.isArray(raw)) {
      setWishlistIds(raw.map(String));
    } else if (!isAuthenticated) {
      setWishlistIds([]);
    }
  }, [user, isAuthenticated]);

  // Load active departments for dropdown.
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ success: boolean; data: Array<{ name: string }> }>('/departments', {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setDepartments(res.data.map((d) => d.name));
        }
      })
      .catch(() => {
        // Keep DEFAULT_DEPARTMENTS on failure.
      });
    return () => controller.abort();
  }, []);

  const fetchDoctors = useCallback(
    async (filters: DoctorFilterState, page: number, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<Paginated<DoctorSummary>>('/doctors', {
          auth: false,
          signal,
          query: {
            q: filters.q.trim() || undefined,
            department: filters.department.trim() || undefined,
            location: filters.location.trim() || undefined,
            minFee: filters.minFee.trim() || undefined,
            maxFee: filters.maxFee.trim() || undefined,
            sort: filters.sort,
            page,
            limit: PAGE_LIMIT,
          },
        });
        setResult(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load specialists right now.',
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchDoctors(urlState.filters, urlState.page, controller.signal);
    return () => controller.abort();
  }, [urlState, fetchDoctors]);

  function navigateWithState(nextFilters: DoctorFilterState, nextPage: number) {
    const params = toSearchParams(nextFilters, nextPage);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleDraftChange(next: DoctorFilterState) {
    setDraft(next);
    // Apply dropdown changes (department / sort) immediately for smooth UX.
    if (
      next.department !== urlState.filters.department ||
      next.sort !== urlState.filters.sort
    ) {
      navigateWithState(next, 1);
    }
  }

  function handleApply() {
    navigateWithState(draft, 1);
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
    navigateWithState(EMPTY_FILTERS, 1);
  }

  function goToPage(nextPage: number) {
    navigateWithState(urlState.filters, nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function handleToggleWishlist(doctorId: string) {
    if (!isAuthenticated) {
      toast.info('Sign in to save specialists', {
        description: 'Log in with your patient account to manage your wishlist.',
      });
      return;
    }

    setTogglingId(doctorId);
    try {
      const res = await api.patch<{
        success: boolean;
        wishlist?: string[];
        data?: { wishlist?: string[] };
      }>(`/wishlist/${doctorId}`);
      const nextList = res.wishlist ?? res.data?.wishlist ?? [];
      setWishlistIds(nextList);
      const saved = nextList.includes(doctorId);
      toast.success(saved ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error('Could not update wishlist', {
        description:
          err instanceof ApiError
            ? err.message
            : 'Please try again in a moment.',
      });
    } finally {
      setTogglingId(null);
    }
  }

  const hasActiveFilters = Boolean(
    urlState.filters.q ||
      urlState.filters.department ||
      urlState.filters.location ||
      urlState.filters.minFee ||
      urlState.filters.maxFee ||
      urlState.filters.sort !== 'rating',
  );

  const totalPages = Math.max(result.pages, 1);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8 space-y-2">
        <Badge variant="secondary" className="gap-1.5">
          <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
          BMDC-Verified Specialist Directory
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Find Your Doctor
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Search verified specialists across Dhaka hospitals and online clinics. Compare
          BDT fees, ratings, and availability in real time.
        </p>
      </div>

      <DoctorsFilters
        value={draft}
        departments={departments}
        onChange={handleDraftChange}
        onApply={handleApply}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="mt-6 mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          {loading
            ? 'Searching specialists…'
            : `${result.total} ${result.total === 1 ? 'specialist' : 'specialists'} found`}
        </p>
        {!loading && result.total > 0 && (
          <p>
            Page {result.page} of {totalPages}
          </p>
        )}
      </div>

      {loading ? (
        <DoctorCatalogSkeleton />
      ) : error ? (
        <Card className="border-primary/20">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <p className="text-sm font-medium text-foreground">{error}</p>
            <Button
              variant="outline"
              onClick={() => void fetchDoctors(urlState.filters, urlState.page)}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : result.data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <Stethoscope className="size-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-semibold text-foreground">
                No specialists match your current filters
              </p>
              <p className="text-sm text-muted-foreground">
                Try broadening your fee range, city, or search keywords.
              </p>
            </div>
            {hasActiveFilters && (
              <Button variant="outline" onClick={handleReset}>
                Clear all filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map((doctor) => (
              <DoctorCard
                key={doctor._id}
                doctor={doctor}
                wishlisted={wishlistIds.includes(doctor._id)}
                togglingWishlist={togglingId === doctor._id}
                onToggleWishlist={(id) => void handleToggleWishlist(id)}
              />
            ))}
          </div>

          {result.pages > 1 && (
            <nav
              aria-label="Doctors catalog pagination"
              className="mt-10 flex items-center justify-center gap-3"
            >
              <Button
                type="button"
                variant="outline"
                disabled={result.page <= 1}
                onClick={() => goToPage(result.page - 1)}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Button>

              <span className="px-2 text-sm font-medium text-muted-foreground">
                Page {result.page} of {totalPages}
              </span>

              <Button
                type="button"
                variant="outline"
                disabled={result.page >= totalPages}
                onClick={() => goToPage(result.page + 1)}
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}

export default function DoctorsCatalogPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <DoctorCatalogSkeleton />
        </main>
      }
    >
      <DoctorsCatalogContent />
    </Suspense>
  );
}
