'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { DoctorSummary } from '@/types/doctor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function DoctorAvatar({ doctor }: { doctor: DoctorSummary }) {
  const [failed, setFailed] = useState(false);
  const src = doctor.avatar || doctor.image;

  return (
    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary">
      {src && !failed ? (
        // Doctor avatars can come from external OAuth/ImgBB/Pravatar hosts.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={doctor.name}
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{initialsFor(doctor.name) || 'DR'}</span>
      )}
    </div>
  );
}

function SpecialistSkeletonCard() {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
        <Skeleton className="size-14 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <Skeleton className="h-3.5 w-5/6" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </CardContent>
      <CardFooter className="justify-between border-t border-border/60 pt-4">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-9 w-28 rounded-md" />
      </CardFooter>
    </Card>
  );
}

export function FeaturedSpecialists() {
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeatured = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<{ success: boolean; data: DoctorSummary[] }>(
        '/doctors/featured',
        { auth: false, signal },
      );
      setDoctors(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load featured specialists right now.',
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadFeatured(controller.signal);
    return () => controller.abort();
  }, [loadFeatured]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-2.5 gap-1.5">
            <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
            Top-Rated Specialists
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Featured Verified Doctors
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Consult experienced, BMDC-registered specialists across Dhaka&apos;s leading
            hospitals and diagnostic centers.
          </p>
        </div>

        <Button asChild variant="outline" className="w-fit">
          <Link href="/doctors">
            View All Specialists
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading featured specialists"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <SpecialistSkeletonCard key={idx} />
          ))}
        </div>
      ) : error ? (
        <Card className="border-primary/20 bg-card/80">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-sm font-medium text-foreground">{error}</p>
            <Button variant="outline" onClick={() => void loadFeatured()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : doctors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Stethoscope className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              No featured specialists are available yet.
            </p>
            <Button asChild variant="outline">
              <Link href="/doctors">Browse directory</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor, index) => (
            <motion.div
              key={doctor._id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
              className="h-full"
            >
              <Card className="flex h-full flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft">
                <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
                  <DoctorAvatar doctor={doctor} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-base font-bold text-foreground">
                        {doctor.name}
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <Star className="size-3 fill-current" aria-hidden="true" />
                        {doctor.rating.toFixed(1)}
                      </span>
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
                      'Experienced specialist offering in-person clinic visits and online consultations.'}
                  </p>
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
                      Book Visit
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
