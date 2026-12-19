'use client';

import Link from 'next/link';
import { Heart, RefreshCw, Stethoscope } from 'lucide-react';
import { DoctorCard } from '@/components/doctors/DoctorCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DoctorSummary } from '@/types/doctor';

export interface WishlistPanelProps {
  doctors: DoctorSummary[];
  loading: boolean;
  error: string | null;
  togglingId: string | null;
  onToggle: (doctorId: string) => void;
  onRetry: () => void;
}

export function WishlistPanel({
  doctors,
  loading,
  error,
  togglingId,
  onToggle,
  onRetry,
}: WishlistPanelProps) {
  if (loading && doctors.length === 0) {
    return (
      <div
        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
        aria-busy="true"
        aria-label="Loading saved doctors"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} aria-hidden="true">
            <CardContent className="space-y-3">
              <div className="flex gap-3">
                <Skeleton className="size-14 shrink-0 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-5/6" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-9 w-32 rounded-md" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error && doctors.length === 0) {
    return (
      <Card className="border-destructive/25">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <Heart className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-foreground">Could not load your wishlist</p>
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

  if (doctors.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Heart className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">No saved doctors yet</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Tap the heart icon on any specialist card to save them here for quick follow-up
              bookings.
            </p>
          </div>
          <Button asChild>
            <Link href="/doctors">
              <Stethoscope className="size-4" aria-hidden="true" />
              Browse Specialists
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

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

      <p className="text-xs font-medium text-muted-foreground">
        {doctors.length} saved {doctors.length === 1 ? 'specialist' : 'specialists'} — tap the heart
        to remove.
      </p>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {doctors.map((doctor) => (
          <DoctorCard
            key={doctor._id}
            doctor={doctor}
            wishlisted
            togglingWishlist={togglingId === doctor._id}
            onToggleWishlist={onToggle}
          />
        ))}
      </div>
    </div>
  );
}
