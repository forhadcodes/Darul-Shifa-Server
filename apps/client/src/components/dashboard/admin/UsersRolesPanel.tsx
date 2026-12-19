'use client';

import { useMemo, useState } from 'react';
import {
  Ban,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import type { Role } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formatReviewDate, initialsFor } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AdminUser } from '@/types/admin';

const ROLE_LABELS: Record<Role, string> = {
  user: 'Patient',
  operator: 'Doctor / Clinic',
  admin: 'Administrator',
};

const ROLE_BADGE_CLASS: Record<Role, string> = {
  user: 'border-border bg-muted text-muted-foreground',
  operator: 'border-primary/30 bg-primary/10 text-primary',
  admin: 'border-accent/40 bg-accent/15 text-accent-foreground',
};

const ROLE_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: 'user', label: 'Patient' },
  { value: 'operator', label: 'Doctor / Clinic' },
  { value: 'admin', label: 'Administrator' },
];

const ROLE_FILTERS: Array<{ key: 'all' | Role; label: string }> = [
  { key: 'all', label: 'All roles' },
  { key: 'user', label: 'Patients' },
  { key: 'operator', label: 'Doctors' },
  { key: 'admin', label: 'Admins' },
];

function UserAvatar({ user }: { user: AdminUser }) {
  const image = user.avatar || user.image || null;
  if (image) {
    return (
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-primary/10"
      >
        {/* Avatars may come from OAuth providers or ImgBB. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
    >
      {initialsFor(user.name || 'User')}
    </span>
  );
}

function UserRowSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3.5 w-56 max-w-full" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-36 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

export interface UsersRolesPanelProps {
  users: AdminUser[];
  loading: boolean;
  error: string | null;
  currentUserId?: string;
  busyAction: string | null;
  onRetry: () => void;
  onRequestSuspend: (user: AdminUser) => void;
  onRequestRestore: (user: AdminUser) => void;
  onRequestRoleChange: (user: AdminUser, role: Role) => void;
}

/** Admin directory for role changes and suspend/restore actions. */
export function UsersRolesPanel({
  users,
  loading,
  error,
  currentUserId,
  busyAction,
  onRetry,
  onRequestSuspend,
  onRequestRestore,
  onRequestRoleChange,
}: UsersRolesPanelProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | Role>('all');

  const roleCounts = useMemo(() => {
    const counts: Record<'all' | Role, number> = {
      all: users.length,
      user: 0,
      operator: 0,
      admin: 0,
    };
    for (const item of users) counts[item.role] = (counts[item.role] ?? 0) + 1;
    return counts;
  }, [users]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter !== 'all' && item.role !== roleFilter) return false;
      if (!needle) return true;
      return [item.name, item.email, item.phone].some((field) =>
        (field ?? '').toLowerCase().includes(needle),
      );
    });
  }, [users, query, roleFilter]);

  const hasFilters = query.trim().length > 0 || roleFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Search + role filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or phone…"
            aria-label="Search users"
            className="pr-8 pl-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter users by role"
        >
          {ROLE_FILTERS.map((item) => {
            const active = roleFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setRoleFilter(item.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px] leading-4 font-bold',
                    active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {roleCounts[item.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading && users.length === 0 ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading users">
          <UserRowSkeleton />
          <UserRowSkeleton />
          <UserRowSkeleton />
          <UserRowSkeleton />
        </div>
      ) : error && users.length === 0 ? (
        <Card className="border-destructive/25">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <Users className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Could not load users</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" onClick={onRetry}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : users.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Users className="size-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold text-foreground">No users registered yet</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Patient, doctor and admin accounts will appear here as soon as they sign up.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Search className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">No matching users</p>
              <p className="text-xs text-muted-foreground">
                Try a different search term or role filter.
              </p>
            </div>
            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setRoleFilter('all');
                }}
              >
                Clear filters
              </Button>
            )}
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

          <div className="space-y-3">
            {filtered.map((item) => {
              const isSelf = currentUserId !== undefined && item._id === currentUserId;
              const rowBusy = busyAction !== null && busyAction.endsWith(item._id);
              const joined = item.createdAt ? formatReviewDate(item.createdAt) : '';
              const doctorMeta = [
                item.department,
                item.registrationNumber ? `BMDC ${item.registrationNumber}` : null,
                item.city,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <Card key={item._id}>
                  <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <UserAvatar user={item} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-foreground">{item.name}</p>
                          {isSelf && <Badge variant="secondary">You</Badge>}
                          <Badge
                            variant="outline"
                            className={cn('gap-1', ROLE_BADGE_CLASS[item.role])}
                          >
                            {ROLE_LABELS[item.role]}
                          </Badge>
                          {item.role === 'operator' && item.isVerified && (
                            <Badge
                              variant="outline"
                              className="border-primary/30 bg-primary/10 text-primary"
                            >
                              Verified
                            </Badge>
                          )}
                          {item.isSuspended && <Badge variant="destructive">Suspended</Badge>}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 break-all">
                            <Mail className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                            {item.email}
                          </span>
                          {item.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone
                                className="size-3.5 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                              {item.phone}
                            </span>
                          )}
                        </div>
                        {(doctorMeta || joined) && (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {doctorMeta}
                            {doctorMeta && joined ? ' · ' : ''}
                            {joined ? `Joined ${joined}` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <Select
                        value={item.role}
                        disabled={isSelf || busyAction !== null}
                        onValueChange={(value) => {
                          if (value !== item.role) onRequestRoleChange(item, value as Role);
                        }}
                      >
                        <SelectTrigger
                          size="sm"
                          className="w-[9.75rem]"
                          aria-label={`Role for ${item.name}`}
                          title={
                            isSelf ? 'You cannot change your own admin role' : 'Change portal role'
                          }
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {item.isSuspended ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isSelf || busyAction !== null}
                          title={isSelf ? 'You cannot modify your own account' : undefined}
                          onClick={() => onRequestRestore(item)}
                        >
                          {rowBusy ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <UserCheck className="size-4" aria-hidden="true" />
                          )}
                          Restore Access
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={isSelf || busyAction !== null}
                          title={isSelf ? 'You cannot suspend your own account' : undefined}
                          onClick={() => onRequestSuspend(item)}
                        >
                          {rowBusy ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Ban className="size-4" aria-hidden="true" />
                          )}
                          Suspend
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <UserRound className="size-3.5" aria-hidden="true" />
            Showing {filtered.length} of {users.length} {users.length === 1 ? 'account' : 'accounts'}
          </p>
        </>
      )}
    </div>
  );
}
