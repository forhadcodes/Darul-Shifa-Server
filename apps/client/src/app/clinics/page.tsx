'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Building2,
  FlaskConical,
  HeartPulse,
  Hospital,
  MapPin,
  Phone,
  RefreshCw,
  SearchCheck,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api';
import type { Clinic, Department } from '@/types/clinic';

const ICON_MAP: Record<string, LucideIcon> = {
  HeartPulse,
  Brain,
  Baby,
  Sparkles,
  Bone,
  Stethoscope,
};

function ClinicsSkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Card key={idx} className="h-full">
          <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 space-y-2.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-5 w-16 rounded-md" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
          </CardContent>
          <CardFooter className="gap-2 border-t border-border/60 pt-4">
            <Skeleton className="h-8 flex-1 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

function DepartmentsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Card key={idx} className="h-full">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </CardContent>
          <CardFooter>
            <Skeleton className="h-4 w-32" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="border-primary/20">
      <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <p className="text-sm font-medium text-foreground">{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ClinicsPage() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [clinicsLoading, setClinicsLoading] = useState(true);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [clinicsError, setClinicsError] = useState<string | null>(null);
  const [departmentsError, setDepartmentsError] = useState<string | null>(null);
  const [clinicsReloadKey, setClinicsReloadKey] = useState(0);
  const [departmentsReloadKey, setDepartmentsReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setClinicsLoading(true);
    setClinicsError(null);

    api
      .get<{ success: boolean; data: Clinic[] }>('/clinics', {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => setClinics(Array.isArray(res.data) ? res.data : []))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setClinicsError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load partner clinics right now.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setClinicsLoading(false);
      });

    return () => controller.abort();
  }, [clinicsReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setDepartmentsLoading(true);
    setDepartmentsError(null);

    api
      .get<{ success: boolean; data: Department[] }>('/departments', {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => setDepartments(Array.isArray(res.data) ? res.data : []))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDepartmentsError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load clinical departments right now.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setDepartmentsLoading(false);
      });

    return () => controller.abort();
  }, [departmentsReloadKey]);

  const totalServices = new Set(clinics.flatMap((clinic) => clinic.diagnosticServices)).size;

  return (
    <main className="bg-background">
      <section className="border-b border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Hospital className="size-3.5 text-primary" aria-hidden="true" />
            Partner Network across Dhaka
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Partner Clinics &amp; Diagnostics
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Book In-Person consultations at trusted hospitals and diagnostic centres in Dhaka, or
            match with a specialist by department for an online video visit from anywhere in
            Bangladesh.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              <span className="font-semibold text-foreground">
                {clinicsLoading ? '…' : clinics.length}
              </span>
              partner {clinics.length === 1 ? 'clinic' : 'clinics'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Stethoscope className="size-4 text-primary" aria-hidden="true" />
              <span className="font-semibold text-foreground">
                {departmentsLoading ? '…' : departments.length}
              </span>
              clinical departments
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <FlaskConical className="size-4 text-primary" aria-hidden="true" />
              <span className="font-semibold text-foreground">
                {clinicsLoading ? '…' : totalServices}
              </span>
              diagnostic services
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Hospitals &amp; Diagnostic Centres
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Every partner facility is listed with its Dhaka address, contact number, and the
              diagnostics available on site.
            </p>
          </div>
          <Button asChild variant="outline" className="w-fit">
            <Link href="/doctors">
              Browse all doctors
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {clinicsLoading ? (
          <ClinicsSkeleton />
        ) : clinicsError ? (
          <ErrorCard
            message={clinicsError}
            onRetry={() => setClinicsReloadKey((key) => key + 1)}
          />
        ) : clinics.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <Hospital className="size-9 text-muted-foreground" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-foreground">
                  No partner clinics listed yet
                </p>
                <p className="text-sm text-muted-foreground">
                  Our care team is onboarding hospitals in Dhaka. Please check back soon.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {clinics.map((clinic) => (
              <Card
                key={clinic._id}
                className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-soft"
              >
                <CardHeader className="flex flex-row items-start gap-3.5 space-y-0">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Hospital className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base font-bold text-foreground">
                      {clinic.name}
                    </CardTitle>
                    <CardDescription className="mt-1 flex items-center gap-1">
                      <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                      {clinic.city || 'Dhaka'}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-3">
                  {clinic.address && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {clinic.address}
                    </p>
                  )}

                  {clinic.diagnosticServices.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Diagnostics &amp; Services
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {clinic.diagnosticServices.map((service) => (
                          <Badge key={service} variant="muted" className="text-[11px]">
                            {service}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {clinic.phone && (
                    <p className="mt-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Phone className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <a
                        href={`tel:${clinic.phone.replace(/[^\d+]/g, '')}`}
                        className="font-medium transition-colors hover:text-primary"
                      >
                        {clinic.phone}
                      </a>
                    </p>
                  )}
                </CardContent>

                <CardFooter className="mt-auto items-center gap-2 border-t border-border/60 pt-4">
                  <Button asChild size="sm" className="flex-1">
                    <Link
                      href={`/doctors?location=${encodeURIComponent(clinic.name)}`}
                    >
                      Doctors here
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                  {clinic.phone && (
                    <Button asChild size="sm" variant="outline">
                      <a href={`tel:${clinic.phone.replace(/[^\d+]/g, '')}`}>
                        <Phone className="size-3.5" aria-hidden="true" />
                        Call
                      </a>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="mb-7">
            <Badge variant="secondary" className="mb-2.5">
              Clinical Departments
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Find a Specialist by Department
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Choose a department to see every BMDC-verified specialist accepting In-Person and
              Online consultations.
            </p>
          </div>

          {departmentsLoading ? (
            <DepartmentsSkeleton />
          ) : departmentsError ? (
            <ErrorCard
              message={departmentsError}
              onRetry={() => setDepartmentsReloadKey((key) => key + 1)}
            />
          ) : departments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                <Stethoscope className="size-9 text-muted-foreground" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-foreground">
                    No departments available yet
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Clinical departments will appear here once they are activated.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/doctors">Browse all doctors</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept) => {
                const Icon = (dept.icon && ICON_MAP[dept.icon]) || Stethoscope;
                return (
                  <Link
                    key={dept._id}
                    href={`/doctors?department=${encodeURIComponent(dept.name)}`}
                    className="group block h-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <Card className="flex h-full flex-col transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-soft">
                      <CardHeader className="flex flex-row items-center gap-3.5 space-y-0">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <CardTitle className="text-base font-bold text-foreground">
                          {dept.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {dept.description ||
                            `Consult verified ${dept.name} specialists in Dhaka or online.`}
                        </p>
                      </CardContent>
                      <CardFooter className="mt-auto pt-2 text-xs font-semibold text-primary">
                        <span className="inline-flex items-center gap-1.5">
                          Browse {dept.name} doctors
                          <ArrowRight
                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </CardFooter>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="overflow-hidden border-primary/20 shadow-soft">
          <CardContent className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
                <SearchCheck className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Not sure which specialist you need?
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Describe your symptoms to our AI triage assistant to get a suggested department
                  and urgency level, or browse the full directory directly.
                </p>
              </div>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Button asChild>
                <Link href="/doctors">
                  Find a Doctor
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai-assistant">Try AI Assistant</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
