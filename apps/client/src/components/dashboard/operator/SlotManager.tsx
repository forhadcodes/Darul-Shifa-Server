'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CircleCheck,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  type LucideIcon,
} from 'lucide-react';
import type { Mode, SlotStatus } from '@darul-shifa/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { formatSlotDate, formatSlotRange } from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { OperatorSlot } from '@/types/operator';
import { DeleteSlotDialog, SlotEditDialog } from './OperatorDialogs';
import { ModeSelector } from './ModeSelector';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function localIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function validateCreate(fields: {
  date: string;
  startTime: string;
  endTime: string;
  fee: string;
}): string | null {
  if (!DATE_RE.test(fields.date)) return 'Choose a valid chamber date.';
  if (!TIME_RE.test(fields.startTime) || !TIME_RE.test(fields.endTime)) {
    return 'Enter both start and end times (24-hour HH:mm).';
  }
  if (fields.startTime >= fields.endTime) return 'End time must be after the start time.';
  const feeNumber = Number(fields.fee);
  if (!fields.fee.trim() || !Number.isFinite(feeNumber) || feeNumber <= 0) {
    return 'Enter a consultation fee greater than ৳0.';
  }
  return null;
}

const SLOT_STATUS_META: Record<
  SlotStatus,
  { label: string; className: string; icon: LucideIcon }
> = {
  available: {
    label: 'Available',
    className: 'border-primary/30 bg-primary/10 text-primary',
    icon: CircleCheck,
  },
  held: {
    label: 'Held',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  booked: {
    label: 'Booked',
    className: 'border-border bg-muted text-muted-foreground',
    icon: CalendarCheck2,
  },
};

const FILTERS: Array<{ key: 'all' | SlotStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'available', label: 'Available' },
  { key: 'held', label: 'Held' },
  { key: 'booked', label: 'Booked' },
];

export interface SlotManagerProps {
  slots: OperatorSlot[];
  loading: boolean;
  error: string | null;
  readOnly?: boolean;
  onRetry: () => void;
  onSlotCreated: (slot: OperatorSlot) => void;
  onSlotUpdated: (slot: OperatorSlot) => void;
  onSlotDeleted: (slotId: string) => void;
}

/** Operator chamber slot workspace: publish form + grouped slot list with edit/delete. */
export function SlotManager({
  slots,
  loading,
  error,
  readOnly = false,
  onRetry,
  onSlotCreated,
  onSlotUpdated,
  onSlotDeleted,
}: SlotManagerProps) {
  const toast = useToast();

  const [date, setDate] = useState(() => localIsoDate(1));
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('17:30');
  const [fee, setFee] = useState('1000');
  const [mode, setMode] = useState<Mode>('In-Person');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [filter, setFilter] = useState<'all' | SlotStatus>('all');
  const [editTarget, setEditTarget] = useState<OperatorSlot | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OperatorSlot | null>(null);

  const today = localIsoDate(0);

  const counts = useMemo(() => {
    const result: Record<'all' | SlotStatus, number> = {
      all: slots.length,
      available: 0,
      held: 0,
      booked: 0,
    };
    for (const slot of slots) result[slot.status] += 1;
    return result;
  }, [slots]);

  const grouped = useMemo(() => {
    const visible = filter === 'all' ? slots : slots.filter((slot) => slot.status === filter);
    const map = new Map<string, OperatorSlot[]>();
    for (const slot of visible) {
      const list = map.get(slot.date);
      if (list) list.push(slot);
      else map.set(slot.date, [slot]);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, daySlots]) => ({
        date: day,
        daySlots: daySlots.slice().sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }));
  }, [slots, filter]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating || readOnly) return;

    const problem = validateCreate({ date, startTime, endTime, fee });
    if (problem) {
      setFormError(problem);
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      const res = await api.post<{ success: boolean; data: OperatorSlot }>('/slots', {
        date,
        startTime,
        endTime,
        fee: Number(fee),
        mode,
      });
      onSlotCreated(res.data);
      setFilter('all');
      setStartTime('');
      setEndTime('');
      toast.success('Chamber slot published', {
        description: `${formatSlotDate(res.data.date)} · ${formatSlotRange(
          res.data.startTime,
          res.data.endTime,
        )} · ${formatBDT(res.data.fee)}`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFormError(err.message);
        toast.error('Slot overlaps an existing slot', {
          description:
            'Adjust the date or time range — you already have an overlapping chamber slot on that day.',
        });
      } else if (err instanceof ApiError && err.status === 403) {
        setFormError(err.message);
        toast.error('Verification required', {
          description: 'Your doctor account must be verified by an admin before publishing slots.',
        });
      } else {
        const message =
          err instanceof ApiError ? err.message : 'Could not publish the slot. Please try again.';
        setFormError(message);
        toast.error('Slot not created', { description: message });
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* Create slot form */}
        <Card className="h-fit xl:sticky xl:top-24">
          <CardContent className="p-4 sm:p-5">
            <div className="mb-4 flex items-start gap-2.5">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                aria-hidden="true"
              >
                <CalendarPlus className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">Publish a Chamber Slot</h3>
                <p className="text-xs text-muted-foreground">
                  Add an open time patients can book and pay for in BDT.
                </p>
              </div>
            </div>

            {readOnly && (
              <div
                role="status"
                className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
              >
                <span className="font-semibold">Verification pending.</span> An admin must approve
                your BMDC registration before you can publish or edit chamber slots. You can still
                manage your patient queue.
              </div>
            )}

            <form onSubmit={(event) => void handleCreate(event)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="slot-date" className="text-sm font-medium text-foreground">
                  Chamber date
                </label>
                <Input
                  id="slot-date"
                  type="date"
                  min={today}
                  value={date}
                  disabled={creating || readOnly}
                  onChange={(event) => {
                    setDate(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="slot-start" className="text-sm font-medium text-foreground">
                    Start time
                  </label>
                  <Input
                    id="slot-start"
                    type="time"
                    value={startTime}
                    disabled={creating || readOnly}
                    onChange={(event) => {
                      setStartTime(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="slot-end" className="text-sm font-medium text-foreground">
                    End time
                  </label>
                  <Input
                    id="slot-end"
                    type="time"
                    value={endTime}
                    disabled={creating || readOnly}
                    onChange={(event) => {
                      setEndTime(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="slot-fee" className="text-sm font-medium text-foreground">
                  Consultation fee (BDT)
                </label>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-primary"
                    aria-hidden="true"
                  >
                    ৳
                  </span>
                  <Input
                    id="slot-fee"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={fee}
                    disabled={creating || readOnly}
                    onChange={(event) => {
                      setFee(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="pl-7"
                    placeholder="1000"
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Stored in BDT and converted to Stripe minor units at checkout.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium text-foreground">Consultation mode</span>
                <ModeSelector
                  value={mode}
                  onChange={setMode}
                  disabled={creating || readOnly}
                  idPrefix="create-mode"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
                >
                  {formError}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={creating || readOnly}>
                {creating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Publishing…
                  </>
                ) : (
                  <>
                    <Plus className="size-4" aria-hidden="true" />
                    Publish Slot
                  </>
                )}
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Overlapping time ranges on the same date are rejected with a conflict warning.
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Slot list */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter slots by status">
            {FILTERS.map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item.key)}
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
                    {counts[item.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {loading && slots.length === 0 ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading chamber slots">
              {Array.from({ length: 3 }).map((_, index) => (
                <Card key={index} aria-hidden="true">
                  <CardContent className="space-y-3 p-4">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3.5 w-64 max-w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error && slots.length === 0 ? (
            <Card className="border-destructive/25">
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                  <CalendarClock className="size-6" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">Could not load your chamber slots</p>
                  <p className="mx-auto max-w-md text-sm text-muted-foreground">{error}</p>
                </div>
                <Button type="button" variant="outline" onClick={onRetry}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Try Again
                </Button>
              </CardContent>
            </Card>
          ) : slots.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <CalendarClock className="size-7" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="text-lg font-bold text-foreground">No chamber slots yet</p>
                  <p className="mx-auto max-w-md text-sm text-muted-foreground">
                    Use the form to publish your first available time. Patients can then book and
                    pay for it from your public profile.
                  </p>
                </div>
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

              {grouped.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                    <p className="text-sm font-semibold text-foreground">No {filter} slots</p>
                    <p className="text-xs text-muted-foreground">
                      Try another filter to see the rest of your chamber schedule.
                    </p>
                    <Button type="button" size="sm" variant="outline" onClick={() => setFilter('all')}>
                      Show all slots
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-5">
                  {grouped.map((group) => {
                    const isToday = group.date === today;
                    const isPast = group.date < today;
                    return (
                      <section
                        key={group.date}
                        aria-label={formatSlotDate(group.date)}
                        className="space-y-2"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                          <h3 className="text-sm font-bold text-foreground">
                            {formatSlotDate(group.date)}
                          </h3>
                          {isToday && <Badge variant="secondary">Today</Badge>}
                          {isPast && <Badge variant="muted">Past</Badge>}
                          <span className="text-xs text-muted-foreground">
                            · {group.daySlots.length}{' '}
                            {group.daySlots.length === 1 ? 'slot' : 'slots'}
                          </span>
                        </div>

                        <div className="grid gap-3">
                          {group.daySlots.map((slot) => {
                            const meta = SLOT_STATUS_META[slot.status];
                            const StatusIcon = meta.icon;
                            const locked = slot.status !== 'available';
                            return (
                              <Card
                                key={slot._id}
                                className={cn(
                                  'transition-colors hover:border-primary/25',
                                  locked && 'bg-muted/20',
                                )}
                              >
                                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                                      <Clock
                                        className="size-4 shrink-0 text-primary"
                                        aria-hidden="true"
                                      />
                                      {formatSlotRange(slot.startTime, slot.endTime)}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                      {slot.mode === 'Online' ? (
                                        <Video
                                          className="size-4 shrink-0 text-primary"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <MapPin
                                          className="size-4 shrink-0 text-primary"
                                          aria-hidden="true"
                                        />
                                      )}
                                      {slot.mode}
                                    </span>
                                    <span className="text-sm font-bold text-primary">
                                      {formatBDT(slot.fee)}
                                    </span>
                                    <Badge variant="outline" className={cn('gap-1', meta.className)}>
                                      <StatusIcon className="size-3" aria-hidden="true" />
                                      {meta.label}
                                    </Badge>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={locked || readOnly}
                                      title={
                                        locked
                                          ? 'Held or booked slots cannot be edited'
                                          : undefined
                                      }
                                      onClick={() => setEditTarget(slot)}
                                    >
                                      <Pencil className="size-3.5" aria-hidden="true" />
                                      Edit
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                      disabled={locked || readOnly}
                                      title={
                                        locked
                                          ? 'Held or booked slots cannot be deleted'
                                          : undefined
                                      }
                                      onClick={() => setDeleteTarget(slot)}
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
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <SlotEditDialog
        slot={editTarget}
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        onSaved={(updated) => {
          onSlotUpdated(updated);
        }}
        onStale={onRetry}
      />

      <DeleteSlotDialog
        slot={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onDeleted={onSlotDeleted}
        onConflict={onRetry}
      />
    </>
  );
}
