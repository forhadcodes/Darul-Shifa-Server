'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  FileText,
  Loader2,
  Trash2,
  TriangleExclamationPoint,
} from 'lucide-react';
import type { Mode } from '@darul-shifa/shared';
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
import { formatSlotDate, formatSlotRange } from '@/lib/format';
import { downloadPrescriptionPdf } from '@/lib/pdfGenerator';
import { formatBDT } from '@/lib/utils';
import type { DoctorProfile } from '@/types/doctor';
import type { OperatorAppointment, OperatorSlot } from '@/types/operator';
import { ModeSelector } from './ModeSelector';

const MAX_TEXT = 5000;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateSlotFields(fields: {
  date: string;
  startTime: string;
  endTime: string;
  fee: string;
}): string | null {
  if (!DATE_RE.test(fields.date)) return 'Choose a valid chamber date.';
  if (!TIME_RE.test(fields.startTime) || !TIME_RE.test(fields.endTime)) {
    return 'Use 24-hour HH:mm times for start and end.';
  }
  if (fields.startTime >= fields.endTime) return 'End time must be after the start time.';
  const feeNumber = Number(fields.fee);
  if (!fields.fee.trim() || !Number.isFinite(feeNumber) || feeNumber <= 0) {
    return 'Enter a consultation fee greater than ৳0.';
  }
  return null;
}

const ERROR_BOX_CLASS =
  'rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive';

/** Operator modal to write or update a prescription + consultation notes. */
export function PrescriptionNotesDialog({
  appointment,
  doctorName: fallbackDoctorName,
  open,
  onOpenChange,
  onSaved,
}: {
  appointment: OperatorAppointment | null;
  /** Signed-in doctor's display name; the public profile supplies BMDC details. */
  doctorName?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (appointment: OperatorAppointment) => void;
}) {
  const toast = useToast();
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<{
    name?: string;
    registrationNumber?: string;
    department?: string;
    clinicAffiliation?: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setPrescription(appointment?.prescription ?? '');
    setNotes(appointment?.consultationNotes ?? '');
    setError(null);
    setSubmitting(false);
  }, [open, appointment?._id, appointment?.prescription, appointment?.consultationNotes]);

  // Public doctor profile carries the BMDC registration printed on the PDF header.
  const doctorIdForProfile = appointment?.doctorId ?? null;
  useEffect(() => {
    if (!open || !doctorIdForProfile) return;
    const controller = new AbortController();
    setDoctorProfile(null);

    api
      .get<{ success: boolean; data: DoctorProfile }>(`/doctors/${doctorIdForProfile}`, {
        auth: false,
        signal: controller.signal,
      })
      .then((res) => {
        if (controller.signal.aborted || !res.data) return;
        setDoctorProfile({
          name: res.data.name,
          registrationNumber: res.data.registrationNumber,
          department: res.data.department,
          clinicAffiliation: res.data.clinicAffiliation,
        });
      })
      .catch(() => {
        // The PDF falls back to the signed-in doctor name when the profile is unavailable.
      });

    return () => controller.abort();
  }, [open, doctorIdForProfile]);

  const patientName = appointment?.patient?.name ?? 'Patient';
  const hasExisting = Boolean(appointment?.prescription);
  const contactLine = [appointment?.patient?.email, appointment?.patient?.phone]
    .filter(Boolean)
    .join(' · ');

  function handleDownloadPdf() {
    if (!appointment) return;
    const trimmedPrescription = prescription.trim();
    if (!trimmedPrescription) {
      setError('Write a prescription before downloading the PDF.');
      return;
    }

    downloadPrescriptionPdf({
      appointmentId: appointment._id,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      mode: appointment.mode,
      patient: {
        name: patientName,
        email: appointment.patient?.email ?? null,
        phone: appointment.patient?.phone ?? null,
      },
      doctor: {
        name: doctorProfile?.name ?? fallbackDoctorName ?? 'Consulting Doctor',
        registrationNumber: doctorProfile?.registrationNumber ?? null,
        department: doctorProfile?.department ?? null,
        clinicAffiliation: doctorProfile?.clinicAffiliation ?? null,
      },
      symptoms: appointment.symptoms ?? null,
      prescription: trimmedPrescription,
      consultationNotes: notes.trim() || null,
      issuedAt: appointment.updatedAt ?? appointment.createdAt ?? new Date().toISOString(),
    });

    const safeId = appointment._id.replace(/[^A-Za-z0-9_-]/g, '') || 'visit';
    toast.success('Prescription PDF downloaded', {
      description: `${patientName} · ${formatSlotDate(appointment.date)} · darul-shifa-prescription-${safeId}.pdf`,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!appointment || submitting) return;

    const trimmedPrescription = prescription.trim();
    const trimmedNotes = notes.trim();
    if (trimmedPrescription.length < 1) {
      setError('Write a prescription before saving.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.patch<{ success: boolean; data: OperatorAppointment }>(
        `/appointments/${appointment._id}/prescription`,
        { prescription: trimmedPrescription, consultationNotes: trimmedNotes },
      );
      toast.success('Prescription saved', {
        description: `${patientName} can now view the prescription and consultation notes in their patient dashboard.`,
      });
      onSaved(res.data);
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Could not save the prescription. Please try again.';
      setError(message);
      toast.error('Prescription not saved', { description: message });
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="size-5 text-primary" aria-hidden="true" />
            Prescription &amp; Consultation Notes
          </DialogTitle>
          <DialogDescription>
            {appointment
              ? `${patientName} · ${formatSlotDate(appointment.date)} · ${appointment.timeSlot}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        {appointment && (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            <div className="space-y-1.5 rounded-lg border border-primary/15 bg-secondary/40 p-3 text-xs">
              <p className="text-sm font-semibold text-foreground">{patientName}</p>
              <p className="text-muted-foreground">
                {contactLine || 'No contact details on file'}
              </p>
              {appointment.symptoms && (
                <p className="mt-1 border-t border-border/60 pt-2 leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground">Symptoms: </span>
                  {appointment.symptoms}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="op-prescription" className="text-sm font-medium text-foreground">
                  Prescription
                </label>
                <span className="text-xs text-muted-foreground">
                  {prescription.length}/{MAX_TEXT}
                </span>
              </div>
              <Textarea
                id="op-prescription"
                value={prescription}
                maxLength={MAX_TEXT}
                rows={6}
                required
                disabled={submitting}
                aria-invalid={Boolean(error) && prescription.trim().length === 0}
                onChange={(event) => {
                  setPrescription(event.target.value);
                  if (error) setError(null);
                }}
                placeholder={
                  'Write medicines with strength, dose and duration, e.g.\nTab. Napa 500 mg — 1 tablet after meals, twice daily for 5 days\nFollow-up after 1 week.'
                }
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="op-notes" className="text-sm font-medium text-foreground">
                  Consultation Notes{' '}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <span className="text-xs text-muted-foreground">
                  {notes.length}/{MAX_TEXT}
                </span>
              </div>
              <Textarea
                id="op-notes"
                value={notes}
                maxLength={MAX_TEXT}
                rows={3}
                disabled={submitting}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Chief complaints, examination findings, advice and follow-up plan…"
              />
            </div>

            {error && (
              <p role="alert" className={ERROR_BOX_CLASS}>
                {error}
              </p>
            )}

            <DialogFooter className="sm:flex-wrap">
              <Button
                type="button"
                variant="outline"
                disabled={submitting || prescription.trim().length === 0}
                onClick={handleDownloadPdf}
              >
                <Download className="size-4" aria-hidden="true" />
                Download PDF
              </Button>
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
                ) : (
                  <>
                    <FileText className="size-4" aria-hidden="true" />
                    {hasExisting ? 'Update Prescription' : 'Save Prescription'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Edit an unbooked chamber slot; shows a toast + inline error on 409 overlap. */
export function SlotEditDialog({
  slot,
  open,
  onOpenChange,
  onSaved,
  onStale,
}: {
  slot: OperatorSlot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (slot: OperatorSlot) => void;
  onStale: () => void;
}) {
  const toast = useToast();
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [fee, setFee] = useState('');
  const [mode, setMode] = useState<Mode>('In-Person');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !slot) return;
    setDate(slot.date);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setFee(String(slot.fee));
    setMode(slot.mode);
    setError(null);
    setSubmitting(false);
  }, [open, slot]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slot || submitting) return;

    const problem = validateSlotFields({ date, startTime, endTime, fee });
    if (problem) {
      setError(problem);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.patch<{ success: boolean; data: OperatorSlot }>(
        `/slots/${slot._id}`,
        { date, startTime, endTime, fee: Number(fee), mode },
      );
      toast.success('Chamber slot updated', {
        description: `${formatSlotDate(res.data.date)} · ${formatSlotRange(
          res.data.startTime,
          res.data.endTime,
        )} · ${formatBDT(res.data.fee)}`,
      });
      onSaved(res.data);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const overlap = err.message.toLowerCase().includes('overlap');
        setError(err.message);
        toast.error(overlap ? 'Slot overlaps an existing slot' : 'Slot cannot be edited', {
          description: overlap
            ? 'Adjust the date or time range so it does not collide with another chamber slot.'
            : err.message,
        });
        if (!overlap) {
          onOpenChange(false);
          onStale();
        }
      } else if (err instanceof ApiError && err.status === 404) {
        toast.error('Slot no longer exists', {
          description: 'The slot was removed or changed elsewhere. Refreshing your slots.',
        });
        onOpenChange(false);
        onStale();
      } else {
        const message =
          err instanceof ApiError ? err.message : 'Could not update the slot. Please try again.';
        setError(message);
        toast.error('Slot not updated', { description: message });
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
          <DialogTitle>Edit Chamber Slot</DialogTitle>
          <DialogDescription>
            {slot
              ? `Currently ${formatSlotDate(slot.date)} · ${formatSlotRange(
                  slot.startTime,
                  slot.endTime,
                )} · ${formatBDT(slot.fee)}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        {slot && (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="edit-slot-date" className="text-sm font-medium text-foreground">
                Chamber date
              </label>
              <Input
                id="edit-slot-date"
                type="date"
                value={date}
                disabled={submitting}
                onChange={(event) => {
                  setDate(event.target.value);
                  if (error) setError(null);
                }}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="edit-slot-start" className="text-sm font-medium text-foreground">
                  Start time
                </label>
                <Input
                  id="edit-slot-start"
                  type="time"
                  value={startTime}
                  disabled={submitting}
                  onChange={(event) => {
                    setStartTime(event.target.value);
                    if (error) setError(null);
                  }}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="edit-slot-end" className="text-sm font-medium text-foreground">
                  End time
                </label>
                <Input
                  id="edit-slot-end"
                  type="time"
                  value={endTime}
                  disabled={submitting}
                  onChange={(event) => {
                    setEndTime(event.target.value);
                    if (error) setError(null);
                  }}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-slot-fee" className="text-sm font-medium text-foreground">
                Consultation fee (BDT)
              </label>
              <Input
                id="edit-slot-fee"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={fee}
                disabled={submitting}
                onChange={(event) => {
                  setFee(event.target.value);
                  if (error) setError(null);
                }}
                required
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-sm font-medium text-foreground">Consultation mode</span>
              <ModeSelector value={mode} onChange={setMode} disabled={submitting} idPrefix="edit-mode" />
            </div>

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
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Delete confirmation for an unbooked slot (ShadCN Dialog, never window.confirm). */
export function DeleteSlotDialog({
  slot,
  open,
  onOpenChange,
  onDeleted,
  onConflict,
}: {
  slot: OperatorSlot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: (slotId: string) => void;
  onConflict: () => void;
}) {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDeleting(false);
    setError(null);
  }, [open, slot?._id]);

  async function handleDelete() {
    if (!slot || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete<{ success: boolean; message?: string }>(`/slots/${slot._id}`);
      toast.success('Chamber slot deleted', {
        description: `${formatSlotDate(slot.date)} · ${formatSlotRange(
          slot.startTime,
          slot.endTime,
        )} has been removed from your public availability.`,
      });
      onDeleted(slot._id);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
        toast.error('Slot cannot be deleted', { description: err.message });
        onOpenChange(false);
        onConflict();
      } else {
        const message =
          err instanceof ApiError ? err.message : 'Could not delete the slot. Please try again.';
        setError(message);
        toast.error('Slot not deleted', { description: message });
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!deleting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleExclamationPoint className="size-5 text-destructive" aria-hidden="true" />
            Delete this chamber slot?
          </DialogTitle>
          <DialogDescription>
            {slot
              ? `${formatSlotDate(slot.date)} · ${formatSlotRange(
                  slot.startTime,
                  slot.endTime,
                )} · ${slot.mode} · ${formatBDT(slot.fee)}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Patients will no longer see or book this chamber time, and the removal cannot be undone.
          Slots that are held or already booked cannot be deleted.
        </p>

        {error && (
          <p role="alert" className={ERROR_BOX_CLASS}>
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={deleting}
            onClick={() => onOpenChange(false)}
          >
            Keep Slot
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => void handleDelete()}
          >
            {deleting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Deleting…
              </>
            ) : (
              <>
                <Trash2 className="size-4" aria-hidden="true" />
                Delete Slot
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
