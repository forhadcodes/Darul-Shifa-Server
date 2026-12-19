'use client';

import { MessageSquareText, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatReviewDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DoctorReview } from '@/types/doctor';

function StarRating({ value, className }: { value: number; className?: string }) {
  const rounded = Math.round(value);
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn(
            'size-3.5',
            index < rounded
              ? 'fill-amber-500 text-amber-500'
              : 'text-muted-foreground/40',
          )}
        />
      ))}
    </span>
  );
}

export interface ReviewsSectionProps {
  reviews: DoctorReview[];
  averageRating: number;
}

export function ReviewsSection({ reviews, averageRating }: ReviewsSectionProps) {
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((review) => Math.round(review.rating) === star).length;
    const percent = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { star, count, percent };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareText className="size-4 text-primary" aria-hidden="true" />
          Patient Reviews
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
            <MessageSquareText className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">No reviews yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Reviews are published after completed consultations, so only verified patients can
              share their experience.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 rounded-lg border border-border/70 bg-muted/25 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="flex flex-col items-center justify-center gap-1 sm:pr-5">
                <p className="text-4xl font-bold tracking-tight text-foreground">
                  {averageRating.toFixed(1)}
                </p>
                <StarRating value={averageRating} />
                <p className="text-xs text-muted-foreground">
                  {reviews.length} verified {reviews.length === 1 ? 'review' : 'reviews'}
                </p>
              </div>

              <div className="space-y-1.5">
                {distribution.map(({ star, count, percent }) => (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 shrink-0 font-medium text-muted-foreground">
                      {star} star
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-6 shrink-0 text-right text-muted-foreground">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <ul className="space-y-4">
              {reviews.map((review) => (
                <li
                  key={review._id}
                  className="rounded-lg border border-border/70 p-4 transition-colors hover:border-primary/25"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        VP
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">Verified Patient</p>
                        <p className="text-xs text-muted-foreground">
                          Completed consultation
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <StarRating value={review.rating} />
                      <span className="text-xs text-muted-foreground">
                        {formatReviewDate(review.createdAt)}
                      </span>
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
