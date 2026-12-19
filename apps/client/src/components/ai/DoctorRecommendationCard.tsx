'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { initialsFor } from '@/lib/format';
import { formatBDT } from '@/lib/utils';
import type { DoctorSummary } from '@/types/doctor';

/** Compact specialist card shown inside AI triage results. */
export function DoctorRecommendationCard({ doctor }: { doctor: DoctorSummary }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarUrl = doctor.avatar || doctor.image;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3 transition-colors hover:border-primary/35">
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-primary/10 text-xs font-bold text-primary">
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
          initialsFor(doctor.name)
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-bold text-foreground">{doctor.name}</p>
          {doctor.isVerified && (
            <Badge
              variant="outline"
              className="gap-1 border-primary/30 px-1.5 py-0 text-[10px] text-primary"
            >
              <ShieldCheck className="size-2.5" aria-hidden="true" />
              Verified
            </Badge>
          )}
        </div>

        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          {doctor.department && (
            <span className="inline-flex items-center gap-1">
              <Stethoscope className="size-3 text-primary" aria-hidden="true" />
              {doctor.department}
            </span>
          )}
          {doctor.clinicAffiliation && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Building2 className="size-3 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{doctor.clinicAffiliation}</span>
            </span>
          )}
        </p>

        <p className="mt-1 flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-400">
            <Star className="size-3 fill-current" aria-hidden="true" />
            {doctor.rating.toFixed(1)}
          </span>
          <span className="font-bold text-primary">{formatBDT(doctor.consultationFee)}</span>
        </p>
      </div>

      <Button asChild size="sm" variant="outline" className="shrink-0">
        <Link href={`/doctors/${doctor._id}`}>
          Book
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
