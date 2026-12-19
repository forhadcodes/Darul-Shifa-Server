'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Info, Loader2, TriangleExclamationPoint } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import type { AdminDepartment, AdminItemResponse } from '@/types/admin';

const ERROR_BOX_CLASS =
  'rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive';

export interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

/** Shared confirmation modal for admin actions (never window.confirm). */
export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
}: ConfirmActionDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {destructive ? (
              <TriangleExclamationPoint
                className="size-5 shrink-0 text-destructive"
                aria-hidden="true"
              />
            ) : (
              <Info className="size-5 shrink-0 text-primary" aria-hidden="true" />
            )}
            {title}
          </DialogTitle>
          <DialogDescription className="leading-relaxed">{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface DepartmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `null` opens the create form; a department opens the edit form. */
  department: AdminDepartment | null;
  onSaved: (department: AdminDepartment, created: boolean) => void;
}

/** Create or edit a clinical department (POST / PATCH /api/admin/departments). */
export function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
  onSaved,
}: DepartmentFormDialogProps) {
  const toast = useToast();
  const isEdit = department !== null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(department?.name ?? '');
    setDescription(department?.description ?? '');
    setIcon(department?.icon ?? '');
    setIsActive(department?.isActive ?? true);
    setError(null);
    setSubmitting(false);
  }, [open, department]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedIcon = icon.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError('Department name must be between 2 and 80 characters.');
      return;
    }
    if (trimmedDescription.length > 300) {
      setError('Description must be 300 characters or fewer.');
      return;
    }
    if (trimmedIcon.length > 60) {
      setError('Icon name must be 60 characters or fewer.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (isEdit && department) {
        const res = await api.patch<AdminItemResponse<AdminDepartment>>(
          `/admin/departments/${department._id}`,
          {
            name: trimmedName,
            description: trimmedDescription,
            icon: trimmedIcon,
            isActive,
          },
        );
        toast.success('Department updated', {
          description: `${res.data?.name ?? trimmedName} has been saved.`,
        });
        onSaved(res.data, false);
      } else {
        const res = await api.post<AdminItemResponse<AdminDepartment>>('/admin/departments', {
          name: trimmedName,
          description: trimmedDescription || undefined,
          icon: trimmedIcon || undefined,
          isActive,
        });
        toast.success('Department created', {
          description: `${res.data?.name ?? trimmedName} is now available for doctor profiles.`,
        });
        onSaved(res.data, true);
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(err.message);
        toast.error('Department already exists', {
          description: err.message || 'A department with this name is already in the directory.',
        });
      } else if (err instanceof ApiError && err.status === 404) {
        toast.error('Department not found', {
          description: 'It may have been deleted. Refreshing the department list.',
        });
        onOpenChange(false);
      } else {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Could not save the department. Please try again.';
        setError(message);
        toast.error('Department not saved', { description: message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-5 shrink-0 text-primary" aria-hidden="true" />
            {isEdit ? 'Edit Department' : 'Add Department'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update how this specialty appears across doctor profiles and the public directory.'
              : 'Create a clinical department so doctors can be listed under it.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="dept-name" className="text-sm font-medium text-foreground">
              Department name
            </label>
            <Input
              id="dept-name"
              value={name}
              maxLength={80}
              disabled={submitting}
              placeholder="e.g. Cardiology"
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="dept-description" className="text-sm font-medium text-foreground">
                Description{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <span className="text-xs text-muted-foreground">{description.length}/300</span>
            </div>
            <Textarea
              id="dept-description"
              value={description}
              maxLength={300}
              rows={3}
              disabled={submitting}
              placeholder="Short summary shown on department cards, e.g. Heart and vascular care."
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dept-icon" className="text-sm font-medium text-foreground">
              Icon name{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="dept-icon"
              value={icon}
              maxLength={60}
              disabled={submitting}
              placeholder="e.g. HeartPulse"
              onChange={(event) => setIcon(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Lucide icon identifier used on the homepage; leave blank for the default icon.
            </p>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-muted/25 p-3 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              disabled={submitting}
              onChange={(event) => setIsActive(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block font-medium text-foreground">Active department</span>
              <span className="block text-xs text-muted-foreground">
                Inactive departments stay hidden from public listings and new doctor profiles.
              </span>
            </span>
          </label>

          {error && (
            <p role="alert" className={ERROR_BOX_CLASS}>
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Create Department'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
