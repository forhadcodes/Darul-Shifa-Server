'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type { Mode } from '@darul-shifa/shared';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { formatSlotDate, formatSlotRange } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { DoctorProfile, DoctorSlot } from '@/types/doctor';

const MODE_OPTIONS: Array<{
  value: Mode;
  label: string;
  hint: string;
  icon: typeof MapPin;
}> = [
  {
    value: 'In-Person',
    label: 'In-Person',
    hint: 'Visit the clinic or hospital',
    icon: MapPin,
  },
  {
    value: 'Online',
    label: 'Online',
    hint: 'Video call from home',
    icon: Video,
  },
];

const MAX_SYMPTOMS = 1000;

export interface BookingDialogProps {
  doctor: DoctorProfile;
  slot: DoctorSlot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when the server reports the chosen slot is no longer bookable (409). */
  onSlotUnavailable: () => void;
}

export function BookingDialog({
  doctor,
  slot,
  open,
  onOpenChange,
  onSlotUnavailable,
}: BookingDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const { isAuthenticated } = useAuth();

  const [mode, setMode] = useState<Mode>('In-Person');
  const [symptoms, setSymptoms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  // Reset the form each time the dialog opens for a slot.
  useEffect(() => {
    if (!open) return;
    setMode(slot?.mode ?? 'In-Person');
    setSymptoms('');
    setSubmitting(false);
    setRedirecting(false);
  }, [open, slot?.mode, slot?._id]);

  const profileHref = `/doctors/${doctor._id}`;
  const loginHref = `/login?next=${encodeURIComponent(profileHref)}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slot || submitting) return;

    if (!isAuthenticated) {
      toast.info('Sign in to book an appointment', {
        description: 'Use your patient account to reserve a slot and pay securely.',
      });
      onOpenChange(false);
      router.push(loginHref);
      return;
    }

    setSubmitting(true);
    let appointmentId: string | null = null;

    try {
      const created = await api.post<{
        success: boolean;
        data: { _id: string };
      }>('/appointments', {
        slotId: slot._id,
        symptoms: symptoms.trim() || undefined,
        mode,
      });
      appointmentId = created.data._id;

      setRedirecting(true);
      const payment = await api.post<{
        success: boolean;
        data: { checkoutUrl: string; sessionId: string; tranId: string };
      }>('/payments/init', { appointmentId });

      toast.success('Slot reserved', {
        description: 'Redirecting you to secure Stripe checkout…',
      });
      window.location.assign(payment.data.checkoutUrl);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        toast.info('Please sign in again', { description: err.message });
        onOpenChange(false);
        router.push(loginHref);
      } else if (err instanceof ApiError && err.status === 409 && !appointmentId) {
        toast.error('Slot no longer available', {
          description: err.message || 'Another patient just grabbed this time. Pick another slot.',
        });
        onOpenChange(false);
        onSlotUnavailable();
      } else if (appointmentId) {
        // Appointment was created and the slot is held, but Stripe checkout failed to start.
        toast.error('Slot reserved, payment not started', {
          description:
            'Your slot is held for 10 minutes. Retry payment from your patient dashboard.',
        });
        onOpenChange(false);
        router.push('/dashboard/patient');
      } else {
        toast.error('Booking could not be completed', {
          description: err instanceof ApiError ? err.message : 'Please try again in a moment.',
        });
      }
      setRedirecting(false);
    } finally {
      setSubmitting(false);
    }
  }

  const fee = slot?.fee ?? doctor.consultationFee;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            Confirm your consultation details with {doctor.name}. Your slot is held for 10 minutes
            while you complete payment.
          </DialogDescription>
        </DialogHeader>

        {slot && (
          <div className="space-y-5">
            <div className="rounded-lg border border-primary/15 bg-secondary/50 p-4 text-sm">
              <p className="font-semibold text-foreground">{doctor.name}</p>
              <div className="mt-2 grid gap-1.5 text-muted-foreground">
                <p className="flex items-center gap-2">
                  <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  {formatSlotDate(slot.date)}
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  {formatSlotRange(slot.startTime, slot.endTime)}
                </p>
                {slot.clinicAffiliation && (
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    {slot.clinicAffiliation}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3">
                <span className="text-xs font-medium text-muted-foreground uppercase">
                  Consultation Fee
                </span>
                <span className="text-base font-bold text-primary">{formatBDT(fee)}</span>
              </div>
            </div>

            <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
              <fieldset className="space-y-2" disabled={submitting}>
                <legend className="text-sm font-medium text-foreground">
                  Consultation Mode
                </legend>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Consultation mode">
                  {MODE_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const selected = mode === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setMode(option.value)}
                        className={cn(
                          'flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors',
                          selected
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-background text-muted-foreground hover:border-primary/35',
                        )}
                      >
                        <Icon
                          className={cn(
                            'mt-0.5 size-4 shrink-0',
                            selected ? 'text-primary' : 'text-muted-foreground',
                          )}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{option.label}</span>
                          <span className="block text-xs text-muted-foreground">
                            {option.hint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="booking-symptoms"
                    className="text-sm font-medium text-foreground"
                  >
                    Symptoms &amp; Notes
                  </label>
                  <span className="text-xs text-muted-foreground">
                    {symptoms.length}/{MAX_SYMPTOMS}
                  </span>
                </div>
                <Textarea
                  id="booking-symptoms"
                  value={symptoms}
                  maxLength={MAX_SYMPTOMS}
                  disabled={submitting}
                  onChange={(event) => setSymptoms(event.target.value)}
                  placeholder="Briefly describe your symptoms, how long you have had them, and any current medicines."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Optional, but it helps the doctor prepare for your consultation.
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-md bg-muted/70 p-3 text-xs text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <p>
                  Payments are processed by Stripe in Bangladeshi Taka (BDT). Your appointment
                  is confirmed as soon as payment succeeds.
                </p>
              </div>

              <DialogFooter className="gap-2 pt-1">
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
                      {redirecting ? 'Opening Stripe checkout…' : 'Reserving slot…'}
                    </>
                  ) : (
                    <>
                      <CreditCard className="size-4" aria-hidden="true" />
                      Book &amp; Pay {formatBDT(fee)}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
