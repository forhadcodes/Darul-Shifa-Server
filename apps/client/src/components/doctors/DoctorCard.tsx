'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { DoctorSummary } from '@/types/doctor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

function initialsFor(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export interface DoctorCardProps {
  doctor: DoctorSummary;
  wishlisted?: boolean;
  togglingWishlist?: boolean;
  onToggleWishlist?: (doctorId: string) => void;
}

export function DoctorCard({
  doctor,
  wishlisted = false,
  togglingWishlist = false,
  onToggleWishlist,
}: DoctorCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarUrl = doctor.avatar || doctor.image;

  return (
    <Card className="flex h-full flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft">
      <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary">
          {avatarUrl && !imgFailed ? (
            // Avatars may come from any OAuth, ImgBB, or Pravatar origin.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={doctor.name}
              className="size-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span>{initialsFor(doctor.name) || 'DR'}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/doctors/${doctor._id}`}
              className="truncate text-base font-bold text-foreground transition-colors hover:text-primary"
            >
              {doctor.name}
            </Link>

            {onToggleWishlist && (
              <button
                type="button"
                disabled={togglingWishlist}
                onClick={() => onToggleWishlist(doctor._id)}
                aria-label={wishlisted ? `Remove ${doctor.name} from wishlist` : `Save ${doctor.name} to wishlist`}
                aria-pressed={wishlisted}
                className={cn(
                  'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                  wishlisted
                    ? 'border-primary/30 bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-primary',
                )}
              >
                <Heart
                  className={cn('size-4', wishlisted && 'fill-current')}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {doctor.department && (
              <Badge variant="secondary">{doctor.department}</Badge>
            )}
            {doctor.isVerified && (
              <Badge variant="outline" className="gap-1 border-primary/30 text-primary">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Verified
              </Badge>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <Star className="size-3 fill-current" aria-hidden="true" />
              {doctor.rating.toFixed(1)}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="space-y-1.5 text-xs text-muted-foreground">
          {doctor.clinicAffiliation && (
            <p className="flex items-center gap-1.5">
              <Building2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{doctor.clinicAffiliation}</span>
            </p>
          )}
          <p className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              {doctor.city || 'Dhaka'}
              {doctor.registrationNumber ? ` · ${doctor.registrationNumber}` : ''}
            </span>
          </p>
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {doctor.bio ||
            'BMDC-verified specialist offering in-person clinic visits and telehealth consultations.'}
        </p>

        {doctor.specialtyTags && doctor.specialtyTags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
            {doctor.specialtyTags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="muted" className="text-[11px]">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="mt-auto items-center justify-between border-t border-border/60 pt-4">
        <div>
          <p className="text-[11px] font-medium text-muted-foreground uppercase">
            Consultation Fee
          </p>
          <p className="text-base font-bold text-primary">
            {formatBdt(doctor.consultationFee)}
          </p>
        </div>

        <Button asChild size="sm">
          <Link href={`/doctors/${doctor._id}`}>
            Book Appointment
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
