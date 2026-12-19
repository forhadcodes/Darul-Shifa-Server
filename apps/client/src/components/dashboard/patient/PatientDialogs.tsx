'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  Star,
  TriangleExclamationPoint,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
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
import { formatSlotDate } from '@/lib/format';
import { downloadPrescriptionPdf } from '@/lib/pdfGenerator';
import { cn } from '@/lib/utils';
import type { PatientAppointment } from '@/types/patient';

const MAX_COMMENT = 1000;

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

/** Modal showing the doctor's prescription and consultation notes for a visit. */
export function PrescriptionDialog({
  appointment,
  open,
  onOpenChange,
}: {
  appointment: PatientAppointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const doctorName = appointment?.doctor?.name ?? 'Your doctor';
  const meta = [
    appointment?.doctor?.department,
    appointment?.doctor?.clinicAffiliation,
  ].filter(Boolean);
  const canDownload = Boolean(appointment?.prescription);

  function handleDownloadPdf() {
    if (!appointment?.prescription) return;

    downloadPrescriptionPdf({
      appointmentId: appointment._id,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      mode: appointment.mode,
      patient: {
        name: user?.name ?? 'Patient',
        email: user?.email ?? null,
        phone: user?.phone ?? null,
      },
      doctor: {
        name: doctorName,
        registrationNumber: appointment.doctor?.registrationNumber ?? null,
        department: appointment.doctor?.department ?? null,
        clinicAffiliation: appointment.doctor?.clinicAffiliation ?? null,
      },
      symptoms: appointment.symptoms ?? null,
      prescription: appointment.prescription,
      consultationNotes: appointment.consultationNotes ?? null,
      issuedAt: appointment.updatedAt ?? appointment.createdAt ?? new Date().toISOString(),
    });

    const safeId = appointment._id.replace(/[^A-Za-z0-9_-]/g, '') || 'visit';
    toast.success('Prescription PDF downloaded', {
      description: `Saved as darul-shifa-prescription-${safeId}.pdf`,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="size-5 text-primary" aria-hidden="true" />
            Prescription &amp; Consultation Notes
          </DialogTitle>
          <DialogDescription>
            {appointment
              ? `${doctorName} · ${formatSlotDate(appointment.date)} · ${appointment.timeSlot}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        {appointment && (
          <div className="space-y-4">
            <div className="rounded-lg border border-primary/15 bg-secondary/40 p-3 text-sm">
              <p className="font-semibold text-foreground">{doctorName}</p>
              {meta.length > 0 && (
                <p className="mt-0.5 text-xs text-muted-foreground">{meta.join(' · ')}</p>
              )}
              {appointment.doctor?.registrationNumber && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  BMDC Reg. {appointment.doctor.registrationNumber}
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                {appointment.mode} consultation · {appointment.timeSlot}
              </p>
            </div>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Prescription
              </h3>
              {appointment.prescription ? (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-line text-foreground">
                  {appointment.prescription}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  No prescription has been issued for this visit yet.
                </p>
              )}
            </section>

            {appointment.consultationNotes && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Consultation Notes
                </h3>
                <div className="rounded-lg border border-border/70 bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-line text-foreground">
                  {appointment.consultationNotes}
                </div>
              </section>
            )}

            <p className="text-xs leading-relaxed text-muted-foreground">
              Follow the dosage instructions exactly as written. Contact the clinic or call 999 for
              emergencies — do not self-medicate.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {canDownload && (
            <Button type="button" onClick={handleDownloadPdf}>
              <Download className="size-4" aria-hidden="true" />
              Download PDF
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Star rating + comment dialog for completed visits. */
export function ReviewDialog({
  appointment,
  open,
  onOpenChange,
  onReviewed,
}: {
  appointment: PatientAppointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewed: (appointment: PatientAppointment, reviewAppointmentId?: string) => void;
}) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRating(0);
    setHovered(0);
    setComment('');
    setError(null);
    setSubmitting(false);
  }, [open, appointment?._id]);

  const doctorName = appointment?.doctor?.name ?? 'your doctor';
  const displayedStars = hovered || rating;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!appointment || submitting) return;

    if (rating < 1) {
      setError('Please select a star rating before submitting.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<{
        success: boolean;
        data?: { appointmentId?: string };
      }>('/reviews', {
        doctorId: appointment.doctorId,
        rating,
        comment: comment.trim() || undefined,
      });
      toast.success('Thank you for your review', {
        description: `Your feedback helps other patients choose ${doctorName}.`,
      });
      onReviewed(appointment, res.data?.appointmentId);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.info('Visit already reviewed', { description: err.message });
        onReviewed(appointment);
        onOpenChange(false);
      } else {
        const message =
          err instanceof ApiError ? err.message : 'Could not submit your review. Please try again.';
        setError(message);
        toast.error('Review not submitted', { description: message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rate Your Consultation</DialogTitle>
          <DialogDescription>
            {appointment
              ? `Share your experience with ${doctorName} after your ${formatSlotDate(appointment.date)} visit.`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">Your rating</span>
              {rating > 0 && (
                <Badge variant="secondary" className="gap-1">
                  {rating}/5 · {RATING_LABELS[rating]}
                </Badge>
              )}
            </div>
            <div
              className="flex items-center gap-1"
              role="radiogroup"
              aria-label="Star rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= displayedStars;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? 's' : ''} — ${RATING_LABELS[star]}`}
                    disabled={submitting}
                    onClick={() => {
                      setRating(star);
                      setError(null);
                    }}
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed"
                  >
                    <Star
                      className={cn(
                        'size-7 transition-colors',
                        filled ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/40',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="review-comment" className="text-sm font-medium text-foreground">
                Comment <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <span className="text-xs text-muted-foreground">
                {comment.length}/{MAX_COMMENT}
              </span>
            </div>
            <Textarea
              id="review-comment"
              value={comment}
              maxLength={MAX_COMMENT}
              rows={3}
              disabled={submitting}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Was the doctor attentive? Did you receive clear advice about your treatment?"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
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
            <Button type="submit" disabled={submitting || rating < 1}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Submitting…
                </>
              ) : (
                'Submit Review'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Confirmation dialog for cancelling a pending booking (never uses window.confirm). */
export function CancelBookingDialog({
  appointment,
  open,
  onOpenChange,
  onConfirm,
  submitting,
}: {
  appointment: PatientAppointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  submitting: boolean;
}) {
  const doctorName = appointment?.doctor?.name ?? 'your doctor';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleExclamationPoint className="size-5 text-destructive" aria-hidden="true" />
            Cancel this booking?
          </DialogTitle>
          <DialogDescription>
            {appointment
              ? `This will cancel your ${appointment.mode} appointment with ${doctorName} on ${formatSlotDate(appointment.date)} at ${appointment.timeSlot}.`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm leading-relaxed text-muted-foreground">
          The slot will be released for other patients immediately. Only pending unpaid bookings
          can be cancelled here — for paid visits, please contact the clinic to reschedule.
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Keep Booking
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={() => void onConfirm()}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Cancelling…
              </>
            ) : (
              'Yes, Cancel Booking'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
