'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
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
import {
  RequireAuth,
  ROLE_LABELS,
  normalizeRole,
  useAuth,
} from '@/components/auth/AuthProvider';

interface PortalPlaceholderProps {
  /** When set, only this role may open the route. */
  allowedRoles?: Role[];
  title: string;
  description: string;
  highlights: string[];
  children?: ReactNode;
}

/**
 * Temporary protected workspace used by the Step 15 authentication checkpoint.
 * The real patient, operator, admin and profile screens replace this in later steps.
 */
export function PortalPlaceholder({
  allowedRoles,
  title,
  description,
  highlights,
}: PortalPlaceholderProps) {
  const { user } = useAuth();

  const role = normalizeRole(user?.role);
  const roleLabel = ROLE_LABELS[role];

  return (
    <RequireAuth roles={allowedRoles}>
      <main className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-background">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-brand-coral/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-brand-maroon/15 blur-3xl"
        />

        <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="grid flex-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start"
          >
            <Card className="h-full gap-5">
              <CardHeader className="gap-2">
                <Badge variant="secondary" className="w-fit gap-1.5">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Session active · reload-safe
                </Badge>
                <CardTitle className="mt-1 text-3xl font-semibold tracking-tight text-balance">
                  {title}
                </CardTitle>
                <CardDescription className="text-base leading-relaxed">
                  {description}
                </CardDescription>
              </CardHeader>

              <CardContent className="grid gap-3">
                <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <Sparkles className="size-3.5 text-accent" />
                  Coming to this workspace
                </p>
                <ul className="grid gap-2.5 text-sm text-muted-foreground">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-5">
                <Badge variant="outline">Step 15 auth checkpoint</Badge>
                <span className="text-xs text-muted-foreground">
                  Full dashboard features arrive in the upcoming roadmap steps.
                </span>
              </CardFooter>
            </Card>

            <Card className="h-full gap-5">
              <CardHeader className="gap-1.5">
                <CardTitle className="text-base">Signed-in account</CardTitle>
                <CardDescription>
                  Hydrated from your Better Auth session cookie on every reload.
                </CardDescription>
              </CardHeader>

              <CardContent className="grid gap-4 text-sm">
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground">
                    {user?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.image}
                        alt={user.name ? `${user.name} profile photo` : 'Profile photo'}
                        className="size-full object-cover"
                      />
                    ) : (
                      <UserRound className="size-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>

                <dl className="grid gap-2.5 rounded-lg border border-border/70 bg-muted/40 p-3 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Role</dt>
                    <dd className="font-medium">
                      {roleLabel} <span className="text-muted-foreground">({role})</span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Account status</dt>
                    <dd>
                      <Badge variant={user?.isVerified ? 'accent' : 'muted'}>
                        {role === 'operator'
                          ? user?.isVerified
                            ? 'Verified'
                            : 'Pending review'
                          : 'Active'}
                      </Badge>
                    </dd>
                  </div>
                  {user?.phone ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Phone</dt>
                      <dd className="font-medium">{user.phone}</dd>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Session</dt>
                    <dd className="inline-flex items-center gap-1 font-medium text-primary">
                      <CheckCircle2 className="size-3.5" />
                      Persisted
                    </dd>
                  </div>
                </dl>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Refresh this page — the middleware cookie check and hydrated guard keep you
                  signed in with no 404 or redirect flicker.
                </p>
              </CardContent>

              <CardFooter className="border-t border-border/70 pt-5">
                <Button asChild variant="outline" className="w-full">
                  <Link href="/profile" prefetch={false}>
                    Open profile
                    <ArrowRight />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          </motion.section>
        </div>
      </main>
    </RequireAuth>
  );
}
