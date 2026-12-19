'use client';

import {
  BarChart3,
  CalendarClock,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, formatBDT } from '@/lib/utils';
import type { AdminAnalytics } from '@/types/analytics';

export interface AdminOverviewPanelProps {
  analytics: AdminAnalytics | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** Global platform analytics for the admin overview (GET /api/analytics/admin). */
export function AdminOverviewPanel({
  analytics,
  loading,
  error,
  onRetry,
}: AdminOverviewPanelProps) {
  if (loading && !analytics) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading platform analytics">
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Card aria-hidden="true">
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <BarChart3 className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load platform analytics</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) return null;

  const stats: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Total platform revenue',
      value: formatBDT(analytics.totalRevenue),
      hint: 'Paid consultations across all doctors',
      icon: Wallet,
    },
    {
      label: 'Total users',
      value: String(analytics.totalUsers),
      hint: 'Patients, doctors and administrators',
      icon: Users,
    },
    {
      label: 'Active appointments',
      value: String(analytics.activeAppointments),
      hint: 'Pending, confirmed or in consultation',
      icon: CalendarClock,
    },
  ];

  const specialties = analytics.topSpecialties ?? [];
  const maxCount = Math.max(1, ...specialties.map((item) => item.count));

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          <span>{error}</span>
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="h-full">
              <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 truncate text-2xl font-bold tracking-tight text-foreground">
                    {stat.value}
                  </p>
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

      {/* Top specialties */}
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-5">
          <div className="flex items-start gap-2.5">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <TrendingUp className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-foreground">Top Specialties</h3>
              <p className="text-xs text-muted-foreground">
                Specialties ranked by consultation volume and BDT revenue.
              </p>
            </div>
          </div>

          {specialties.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/80 py-10 text-center">
              <span
                className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"
                aria-hidden="true"
              >
                <TrendingUp className="size-6" />
              </span>
              <p className="text-sm font-semibold text-foreground">No specialty activity yet</p>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                Top specialties are calculated from real bookings and paid consultations.
              </p>
            </div>
          ) : (
            <ol className="space-y-4">
              {specialties.map((item, index) => {
                const widthPercent = Math.max((item.count / maxCount) * 100, 4);
                return (
                  <li key={item.department} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary"
                          aria-hidden="true"
                        >
                          {index + 1}
                        </span>
                        <span className="truncate font-semibold text-foreground">
                          {item.department}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted-foreground">
                          {item.count} {item.count === 1 ? 'consultation' : 'consultations'}
                        </span>
                        <span className="font-bold text-primary">{formatBDT(item.revenue)}</span>
                      </div>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                      aria-hidden="true"
                    >
                      <div
                        className={cn(
                          'h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500',
                        )}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <p className="text-[11px] text-muted-foreground">
            Live totals computed from appointments, payments and registered users.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
