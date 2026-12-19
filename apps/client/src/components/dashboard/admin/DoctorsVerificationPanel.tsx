'use client';

import {
  BadgeCheck,
  Building2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldBan,
  Star,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatReviewDate, initialsFor } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { AdminDoctor } from '@/types/admin';

export type DoctorStatusFilter = 'all' | 'pending' | 'verified';

const FILTERS: Array<{ key: DoctorStatusFilter; label: string }> = [
  { key: 'all', label: 'All doctors' },
  { key: 'pending', label: 'Pending verification' },
  { key: 'verified', label: 'Verified' },
];

function DoctorAvatar({ doctor }: { doctor: AdminDoctor }) {
  const image = doctor.avatar || doctor.image || null;
  if (image) {
    return (
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-primary/10"
      >
        {/* Doctor license/profile photos may come from ImgBB or OAuth providers. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
    >
      {initialsFor(doctor.name || 'Doctor')}
    </span>
  );
}

function DoctorCardSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Skeleton className="size-12 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="flex justify-between">
          <Skeleton className="h-8 w-36 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

export interface DoctorsVerificationPanelProps {
  doctors: AdminDoctor[];
  loading: boolean;
  error: string | null;
  statusFilter: DoctorStatusFilter;
  busyId: string | null;
  onStatusFilterChange: (status: DoctorStatusFilter) => void;
  onRetry: () => void;
  onVerify: (doctor: AdminDoctor, isVerified: boolean) => void;
  onRequestRevoke: (doctor: AdminDoctor) => void;
}

/** Admin queue for approving or revoking doctor verification (BMDC + license review). */
export function DoctorsVerificationPanel({
  doctors,
  loading,
  error,
  statusFilter,
  busyId,
  onStatusFilterChange,
  onRetry,
  onVerify,
  onRequestRevoke,
}: DoctorsVerificationPanelProps) {
  const filterLabel =
    statusFilter === 'pending' ? 'pending' : statusFilter === 'verified' ? 'verified' : '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter doctors by verification status"
        >
          {FILTERS.map((item) => {
            const active = statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => onStatusFilterChange(item.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {loading && doctors.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Updating…
          </span>
        )}
      </div>

      {loading && doctors.length === 0 ? (
        <div className="grid gap-4 xl:grid-cols-2" aria-busy="true" aria-label="Loading doctors">
          <DoctorCardSkeleton />
          <DoctorCardSkeleton />
          <DoctorCardSkeleton />
          <DoctorCardSkeleton />
        </div>
      ) : error && doctors.length === 0 ? (
        <Card className="border-destructive/25">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <Stethoscope className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Could not load doctors</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" onClick={onRetry}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : doctors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BadgeCheck className="size-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold text-foreground">
                {statusFilter === 'pending'
                  ? 'No doctors awaiting verification'
                  : statusFilter === 'verified'
                    ? 'No verified doctors yet'
                    : 'No doctor accounts yet'}
              </p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                {statusFilter === 'pending'
                  ? 'New doctor registrations with BMDC details and licenses will appear here for review.'
                  : 'Doctors appear here once they register with a Doctor / Clinic account.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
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

          <div className="grid gap-4 xl:grid-cols-2">
            {doctors.map((doctor) => {
              const busy = busyId === doctor._id;
              const joined = doctor.createdAt ? formatReviewDate(doctor.createdAt) : '';
              const tags = doctor.specialtyTags ?? [];
              return (
                <Card key={doctor._id} className="h-full">
                  <CardContent className="flex h-full flex-col gap-4 p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <DoctorAvatar doctor={doctor} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold text-foreground">{doctor.name}</h3>
                          {doctor.isVerified ? (
                            <Badge
                              variant="outline"
                              className="gap-1 border-primary/30 bg-primary/10 text-primary"
                            >
                              <BadgeCheck className="size-3" aria-hidden="true" />
                              Verified
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                            >
                              <Clock className="size-3" aria-hidden="true" />
                              Pending verification
                            </Badge>
                          )}
                          {doctor.isSuspended && <Badge variant="destructive">Suspended</Badge>}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {doctor.email && (
                            <span className="inline-flex items-center gap-1 break-all">
                              <Mail className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                              {doctor.email}
                            </span>
                          )}
                          {doctor.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                              {doctor.phone}
                            </span>
                          )}
                        </div>
                        {joined && (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Registered {joined}
                          </p>
                        )}
                      </div>
                    </div>

                    {doctor.bio && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {doctor.bio}
                      </p>
                    )}

                    <dl className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-muted-foreground">BMDC registration</dt>
                        <dd className="mt-0.5 font-semibold break-words text-foreground">
                          {doctor.registrationNumber || 'Not provided'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Department</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                          <Building2
                            className="size-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          {doctor.department || 'Not set'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Clinic affiliation</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {doctor.clinicAffiliation || 'Not provided'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">City</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                          <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                          {doctor.city || 'Not provided'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Consultation fee</dt>
                        <dd className="mt-0.5 font-semibold text-primary">
                          {typeof doctor.consultationFee === 'number' &&
                          doctor.consultationFee > 0
                            ? formatBDT(doctor.consultationFee)
                            : 'Not set'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Patient rating</dt>
                        <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-foreground">
                          <Star
                            className="size-3.5 fill-current text-amber-500"
                            aria-hidden="true"
                          />
                          {typeof doctor.rating === 'number' && doctor.rating > 0
                            ? `${doctor.rating.toFixed(1)} / 5`
                            : 'No reviews yet'}
                        </dd>
                      </div>
                    </dl>

                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="font-medium text-foreground">License document:</span>
                      {doctor.licenseDocUrl ? (
                        <a
                          href={doctor.licenseDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Open uploaded license
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span>Not uploaded yet</span>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                      {doctor.isVerified ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            disabled={busyId !== null}
                            onClick={() => onRequestRevoke(doctor)}
                          >
                            {busy ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <ShieldBan className="size-4" aria-hidden="true" />
                            )}
                            Revoke Verification
                          </Button>
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <UserRound className="size-3.5" aria-hidden="true" />
                            Visible in public search
                          </span>
                        </>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId !== null}
                          onClick={() => onVerify(doctor, true)}
                        >
                          {busy ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <BadgeCheck className="size-4" aria-hidden="true" />
                          )}
                          {busy ? 'Approving…' : 'Approve Doctor'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filterLabel && doctors.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Showing {doctors.length} {filterLabel} {doctors.length === 1 ? 'doctor' : 'doctors'}.
            </p>
          )}
        </>
      )}
    </div>
  );
}
