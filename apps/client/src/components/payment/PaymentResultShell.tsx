'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type PaymentResultTone = 'brand' | 'muted' | 'warning' | 'danger';

const TONE_CLASSES: Record<PaymentResultTone, string> = {
  brand: 'bg-primary/10 text-primary',
  muted: 'bg-muted text-muted-foreground',
  warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  danger: 'bg-destructive/10 text-destructive',
};

export interface PaymentResultShellProps {
  icon: LucideIcon;
  tone?: PaymentResultTone;
  iconClassName?: string;
  title: string;
  description: string;
  children?: ReactNode;
  actions?: ReactNode;
}

/** Shared layout for the /payment/success, /payment/fail and /payment/cancel callbacks. */
export function PaymentResultShell({
  icon: Icon,
  tone = 'brand',
  iconClassName,
  title,
  description,
  children,
  actions,
}: PaymentResultShellProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <Card className="overflow-hidden shadow-soft">
        <CardContent className="flex flex-col items-center gap-4 px-5 py-8 text-center sm:px-8">
          <span
            className={cn(
              'flex size-16 shrink-0 items-center justify-center rounded-2xl',
              TONE_CLASSES[tone],
            )}
          >
            <Icon className={cn('size-8', iconClassName)} aria-hidden="true" />
          </span>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          </div>

          {children}

          {actions && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              {actions}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
