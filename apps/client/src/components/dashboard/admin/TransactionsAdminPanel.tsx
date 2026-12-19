'use client';

import { useMemo, useState } from 'react';
import {
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  ReceiptText,
  RefreshCw,
  Search,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { PaymentStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, formatBDT } from '@/lib/utils';
import type { AdminTransaction } from '@/types/admin';

const STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string; icon: LucideIcon }
> = {
  Pending: {
    label: 'Unpaid',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  Paid: {
    label: 'Paid',
    className: 'border-primary/30 bg-primary/10 text-primary',
    icon: CircleCheck,
  },
  Failed: {
    label: 'Failed',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
    icon: CircleX,
  },
  Cancelled: {
    label: 'Cancelled',
    className: 'border-border bg-muted text-muted-foreground',
    icon: Ban,
  },
};

const FILTERS: Array<{ key: 'all' | PaymentStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'Paid', label: 'Paid' },
  { key: 'Pending', label: 'Unpaid' },
  { key: 'Failed', label: 'Failed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function TransactionSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-2">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-3.5 w-40" />
          </div>
          <Skeleton className="h-6 w-24 rounded-md" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
        <Skeleton className="h-3.5 w-48" />
      </CardContent>
    </Card>
  );
}

export interface TransactionsAdminPanelProps {
  transactions: AdminTransaction[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** Read-only admin ledger of all Stripe payment records (BDT). */
export function TransactionsAdminPanel({
  transactions,
  loading,
  error,
  onRetry,
}: TransactionsAdminPanelProps) {
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');

  const summary = useMemo(() => {
    const counts: Record<'all' | PaymentStatus, number> = {
      all: transactions.length,
      Pending: 0,
      Paid: 0,
      Failed: 0,
      Cancelled: 0,
    };
    let paidTotal = 0;
    let pendingTotal = 0;
    for (const tx of transactions) {
      counts[tx.status] += 1;
      if (tx.status === 'Paid') paidTotal += tx.amount;
      if (tx.status === 'Pending') pendingTotal += tx.amount;
    }
    return { counts, paidTotal, pendingTotal };
  }, [transactions]);

  const filtered = useMemo(
    () => (filter === 'all' ? transactions : transactions.filter((tx) => tx.status === filter)),
    [transactions, filter],
  );

  if (loading && transactions.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading transactions">
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <TransactionSkeleton />
        <TransactionSkeleton />
        <TransactionSkeleton />
      </div>
    );
  }

  if (error && transactions.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ReceiptText className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load transactions</p>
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

  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ReceiptText className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No transactions yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Stripe payment records will appear here once patients start paying for consultations.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const summaryCards: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Collected (Paid)',
      value: formatBDT(summary.paidTotal),
      hint: `${summary.counts.Paid} paid ${summary.counts.Paid === 1 ? 'transaction' : 'transactions'}`,
      icon: Wallet,
    },
    {
      label: 'Awaiting payment',
      value: formatBDT(summary.pendingTotal),
      hint: `${summary.counts.Pending} unpaid ${summary.counts.Pending === 1 ? 'record' : 'records'}`,
      icon: Clock,
    },
    {
      label: 'Total records',
      value: String(summary.counts.all),
      hint: 'All Stripe payment attempts in BDT',
      icon: ReceiptText,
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

      <div className="grid gap-4 sm:grid-cols-3">
        {summaryCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="h-full">
              <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 truncate text-xl font-bold tracking-tight text-foreground">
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

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter transactions by status"
      >
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] leading-4 font-bold',
                  active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                {summary.counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Search className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No {filter === 'Pending' ? 'unpaid' : filter.toLowerCase()} transactions
              </p>
              <p className="text-xs text-muted-foreground">
                Switch the filter to see the rest of the payment ledger.
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => setFilter('all')}>
              Show all transactions
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((tx) => {
            const meta = STATUS_META[tx.status] ?? STATUS_META.Pending;
            const StatusIcon = meta.icon;
            return (
              <Card key={tx._id ?? tx.tranId}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold break-all text-foreground">
                        {tx.tranId}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Booking ref{' '}
                        <span className="font-mono">
                          #{tx.bookingRef.slice(-6).toUpperCase()}
                        </span>{' '}
                        · {tx.currency.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-primary">
                        {formatBDT(tx.amount)}
                      </span>
                      <Badge variant="outline" className={cn('gap-1', meta.className)}>
                        <StatusIcon className="size-3" aria-hidden="true" />
                        {meta.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                      <p className="inline-flex items-center gap-1 text-muted-foreground">
                        <UserRound className="size-3.5 text-primary" aria-hidden="true" />
                        Patient
                      </p>
                      <p className="mt-1 font-semibold text-foreground">
                        {tx.patient?.name ?? 'Unknown patient'}
                      </p>
                      {tx.patient?.email && (
                        <p className="mt-0.5 text-[11px] break-all text-muted-foreground">
                          {tx.patient.email}
                        </p>
                      )}
                    </div>
                    <div className="rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                      <p className="text-muted-foreground">Doctor</p>
                      <p className="mt-1 font-semibold text-foreground">
                        {tx.doctor?.name ?? 'Unknown doctor'}
                      </p>
                      {tx.doctor?.registrationNumber ? (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          BMDC {tx.doctor.registrationNumber}
                        </p>
                      ) : tx.doctor?.email ? (
                        <p className="mt-0.5 text-[11px] break-all text-muted-foreground">
                          {tx.doctor.email}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {tx.paidAt ? `Paid ${formatDateTime(tx.paidAt)}` : 'Not paid yet'}
                    </span>
                    <span>Created {formatDateTime(tx.createdAt)}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
