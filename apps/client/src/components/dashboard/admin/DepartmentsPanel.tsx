'use client';

import {
  Building2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatReviewDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AdminDepartment } from '@/types/admin';

export interface DepartmentsPanelProps {
  departments: AdminDepartment[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAdd: () => void;
  onEdit: (department: AdminDepartment) => void;
  onRequestDelete: (department: AdminDepartment) => void;
}

/** Admin CRUD list for clinical departments. */
export function DepartmentsPanel({
  departments,
  loading,
  error,
  onRetry,
  onAdd,
  onEdit,
  onRequestDelete,
}: DepartmentsPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {loading && departments.length === 0
            ? 'Loading departments…'
            : `${departments.length} ${departments.length === 1 ? 'department' : 'departments'} in the directory`}
        </p>
        <Button type="button" size="sm" onClick={onAdd}>
          <Plus className="size-4" aria-hidden="true" />
          Add Department
        </Button>
      </div>

      {loading && departments.length === 0 ? (
        <div
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          aria-label="Loading departments"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} aria-hidden="true">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-10 shrink-0 rounded-xl" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-8 w-20 rounded-md" />
                  <Skeleton className="h-8 w-20 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error && departments.length === 0 ? (
        <Card className="border-destructive/25">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <Building2 className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Could not load departments</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" onClick={onRetry}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : departments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Building2 className="size-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold text-foreground">No departments yet</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Create departments such as Cardiology or Medicine so doctors can be listed under
                them on the public site.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={onAdd}>
              <Plus className="size-4" aria-hidden="true" />
              Add Department
            </Button>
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

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {departments.map((department) => {
              const updated = department.updatedAt
                ? formatReviewDate(department.updatedAt)
                : department.createdAt
                  ? formatReviewDate(department.createdAt)
                  : '';
              return (
                <Card key={department._id} className="h-full">
                  <CardContent className="flex h-full flex-col gap-3 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                          aria-hidden="true"
                        >
                          <Building2 className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-foreground">
                            {department.name}
                          </h3>
                          {department.icon && (
                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                              Icon: {department.icon}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          department.isActive
                            ? 'border-primary/30 bg-primary/10 text-primary'
                            : 'border-border bg-muted text-muted-foreground',
                        )}
                      >
                        {department.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
                      {department.description?.trim() || 'No description added yet.'}
                    </p>

                    {updated && (
                      <p className="text-[11px] text-muted-foreground">Updated {updated}</p>
                    )}

                    <div className="mt-auto flex items-center gap-2 border-t border-border/60 pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onEdit(department)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onRequestDelete(department)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
