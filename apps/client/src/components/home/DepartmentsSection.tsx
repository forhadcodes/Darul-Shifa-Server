'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface DepartmentItem {
  _id?: string;
  name: string;
  description?: string;
  icon?: string;
}

const ICON_MAP: Record<string, LucideIcon> = {
  HeartPulse,
  Brain,
  Baby,
  Sparkles,
  Bone,
  Stethoscope,
};

const FALLBACK_DEPARTMENTS: DepartmentItem[] = [
  {
    name: 'Cardiology',
    description: 'Heart, hypertension, ECG evaluation, and preventive cardiac consultations.',
    icon: 'HeartPulse',
  },
  {
    name: 'Neurology',
    description: 'Migraine, stroke follow-up, nerve care, and epilepsy specialist support.',
    icon: 'Brain',
  },
  {
    name: 'Pediatrics',
    description: 'Child nutrition, vaccination schedules, growth, and pediatric fever care.',
    icon: 'Baby',
  },
  {
    name: 'Dermatology',
    description: 'Acne, eczema, hair and nail disorders, and clinical skin consultations.',
    icon: 'Sparkles',
  },
  {
    name: 'Orthopedics',
    description: 'Joint pain, spine care, fracture follow-ups, and sports injury recovery.',
    icon: 'Bone',
  },
  {
    name: 'General Medicine',
    description: 'Primary care, diabetes screening, fever evaluation, and routine checkups.',
    icon: 'Stethoscope',
  },
];

export function DepartmentsSection() {
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ success: boolean; data: DepartmentItem[] }>('/departments', {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => {
        const list = Array.isArray(res.data) && res.data.length > 0 ? res.data : FALLBACK_DEPARTMENTS;
        setDepartments(list.slice(0, 6));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDepartments(FALLBACK_DEPARTMENTS);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return (
    <section className="border-y border-border/70 bg-muted/35">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="mb-2.5 gap-1.5">
              <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
              Clinical Specialties
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Browse by Department
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Select a medical department to filter BMDC-verified doctors across Dhaka
              clinics and online consultations.
            </p>
          </div>
          <Link
            href="/clinics"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            View clinics &amp; departments
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="h-full">
                <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                  <Skeleton className="size-11 rounded-xl" />
                  <Skeleton className="h-5 w-32" />
                </CardHeader>
                <CardContent className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-4/5" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-4 w-28" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept) => {
              const Icon = (dept.icon && ICON_MAP[dept.icon]) || Stethoscope;
              return (
                <Link
                  key={dept._id ?? dept.name}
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
                        Find {dept.name} doctors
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
  );
}
