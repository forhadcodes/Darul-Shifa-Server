'use client';

import {
  BarChart3,
  CalendarClock,
  Loader2,
  RefreshCw,
  Star,
  Stethoscope,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBDT } from '@/lib/utils';
import type { OperatorAnalytics } from '@/types/analytics';

function formatMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  return new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' }).format(date);
}

function formatMonthShort(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  const label = new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(date);
  return `${label} '${match[1].slice(2)}`;
}

/** Compact BDT label for chart bars (uses thousands / lakh). */
function compactBDT(amount: number): string {
  if (amount >= 100_000) {
    const value = amount / 100_000;
    return `৳${Number.isInteger(value) ? value : value.toFixed(1)}L`;
  }
  if (amount >= 1_000) {
    const value = amount / 1_000;
    return `৳${Number.isInteger(value) ? value : value.toFixed(1)}k`;
  }
  return `৳${Math.round(amount)}`;
}

function StarRating({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, Number.isFinite(rating) ? rating : 0));
  const fillPercent = (clamped / 5) * 100;
  return (
    <span
      className="relative inline-flex"
      role="img"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
    >
      <span className="inline-flex gap-0.5 text-muted-foreground/35" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star key={index} className="size-5 fill-current" />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 inline-flex gap-0.5 overflow-hidden text-amber-500"
        style={{ width: `${fillPercent}%` }}
        aria-hidden="true"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <Star key={index} className="size-5 shrink-0 fill-current" />
        ))}
      </span>
    </span>
  );
}

export interface AnalyticsPanelProps {
  analytics: OperatorAnalytics | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** Operator earnings + rating analytics powered by GET /api/analytics/operator. */
export function AnalyticsPanel({ analytics, loading, error, onRetry }: AnalyticsPanelProps) {
  if (loading && !analytics) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading analytics">
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Card aria-hidden="true">
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
            <Skeleton className="h-56 w-full rounded-lg" />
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
            <p className="font-semibold text-foreground">Could not load your analytics</p>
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

  const rating = Math.max(0, Math.min(5, analytics.avgRating || 0));
  const monthly = analytics.monthlyVolume ?? [];
  const maxRevenue = Math.max(1, ...monthly.map((item) => item.revenue));
  const totalAppointments = monthly.reduce((sum, item) => sum + item.appointments, 0);

  const statCards: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Total revenue',
      value: formatBDT(analytics.totalRevenue),
      hint: 'Paid consultations recorded on Darul Shifa',
      icon: Wallet,
    },
    {
      label: 'Total consultations',
      value: String(analytics.totalConsultations),
      hint: 'Completed visits across all chamber slots',
      icon: Stethoscope,
    },
    {
      label: 'Average rating',
      value: `${rating.toFixed(1)} / 5`,
      hint: `${analytics.reviewCount} patient ${analytics.reviewCount === 1 ? 'review' : 'reviews'}`,
      icon: Star,
    },
  ];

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
        {statCards.map((stat) => {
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

      {/* Rating detail card */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            >
              <Star className="size-5 fill-current" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">Patient Rating</p>
              <p className="text-xs text-muted-foreground">
                Based on verified reviews from completed consultations.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StarRating rating={rating} />
            <span className="text-xl font-bold tracking-tight text-foreground">
              {rating.toFixed(1)}
            </span>
            <span className="text-xs text-muted-foreground">
              ({analytics.reviewCount} {analytics.reviewCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Revenue chart */}
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                aria-hidden="true"
              >
                <TrendingUp className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">Monthly Revenue</h3>
                <p className="text-xs text-muted-foreground">
                  Paid consultation revenue in BDT per month.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <CalendarClock className="size-3.5 text-primary" aria-hidden="true" />
              {totalAppointments} {totalAppointments === 1 ? 'visit' : 'visits'} in period
            </span>
          </div>

          {monthly.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/80 py-12 text-center">
              <span
                className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"
                aria-hidden="true"
              >
                <BarChart3 className="size-6" />
              </span>
              <p className="text-sm font-semibold text-foreground">No consultation history yet</p>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                Revenue and visit volume will appear here once patients complete paid consultations.
              </p>
            </div>
          ) : (
            <>
              {/* Visual bar chart (decorative; the table below carries the data) */}
              <div className="overflow-x-auto pb-1" aria-hidden="true">
                <div className="flex min-w-[28rem] items-end gap-3 sm:gap-4">
                  {monthly.map((item) => {
                    const heightPercent =
                      item.revenue > 0 ? Math.max((item.revenue / maxRevenue) * 100, 6) : 2;
                    return (
                      <div
                        key={item.month}
                        className="group flex min-w-0 flex-1 flex-col items-center gap-2"
                      >
                        <span className="text-[11px] font-semibold text-foreground">
                          {compactBDT(item.revenue)}
                        </span>
                        <div className="relative flex h-48 w-full items-end justify-center">
                          <div className="absolute inset-x-0 bottom-0 h-px bg-border/70" />
                          <div
                            className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-primary via-primary to-accent transition-all duration-500 group-hover:opacity-85"
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground">
                          {formatMonthShort(item.month)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {item.appointments} {item.appointments === 1 ? 'visit' : 'visits'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Accessible monthly breakdown */}
              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="w-full min-w-[24rem] text-left text-sm">
                  <caption className="sr-only">
                    Monthly consultation volume and BDT revenue
                  </caption>
                  <thead className="bg-muted/40 text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Month
                      </th>
                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        Consultations
                      </th>
                      <th scope="col" className="px-3 py-2 text-right font-semibold">
                        Revenue
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {monthly.map((item) => (
                      <tr key={item.month} className="hover:bg-muted/20">
                        <th scope="row" className="px-3 py-2 font-medium text-foreground">
                          {formatMonth(item.month)}
                        </th>
                        <td className="px-3 py-2 text-right text-muted-foreground">
                          {item.appointments}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-primary">
                          {formatBDT(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {loading && (
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Refreshing analytics…
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
