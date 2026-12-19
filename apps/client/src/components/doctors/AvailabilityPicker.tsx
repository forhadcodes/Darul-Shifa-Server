'use client';

import { useMemo, useState } from 'react';
import { CalendarX2, Clock, MapPin, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  dayOfMonth,
  formatSlotTime,
  friendlySlotDate,
  monthShort,
  weekdayShort,
} from '@/lib/format';
import { cn, formatBDT } from '@/lib/utils';
import type { DoctorSlot } from '@/types/doctor';

export interface AvailabilityPickerProps {
  slots: DoctorSlot[];
  onSelectSlot: (slot: DoctorSlot) => void;
}

export function AvailabilityPicker({ slots, onSelectSlot }: AvailabilityPickerProps) {
  const grouped = useMemo(() => {
    const map = new Map<string, DoctorSlot[]>();
    for (const slot of slots) {
      const list = map.get(slot.date);
      if (list) list.push(slot);
      else map.set(slot.date, [slot]);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date,
        items: items.slice().sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }));
  }, [slots]);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const activeDate =
    selectedDate && grouped.some((group) => group.date === selectedDate)
      ? selectedDate
      : (grouped[0]?.date ?? null);

  const activeGroup = grouped.find((group) => group.date === activeDate) ?? null;

  if (grouped.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
        <CalendarX2 className="size-8 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">No upcoming slots published</p>
          <p className="text-sm text-muted-foreground">
            This specialist has not opened new chambers yet. Please check back soon.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Available dates"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {grouped.map((group) => {
          const active = group.date === activeDate;
          return (
            <button
              key={group.date}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedDate(group.date)}
              title={friendlySlotDate(group.date)}
              className={cn(
                'flex min-w-[4.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-center transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-background text-foreground hover:border-primary/35 hover:bg-secondary/60',
              )}
            >
              <span
                className={cn(
                  'text-[11px] font-medium uppercase',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {weekdayShort(group.date)}
              </span>
              <span className="text-lg leading-none font-bold">{dayOfMonth(group.date)}</span>
              <span
                className={cn(
                  'text-[11px] font-medium',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {monthShort(group.date)}
              </span>
              <span
                className={cn(
                  'mt-1 rounded-full px-1.5 text-[10px] font-semibold',
                  active ? 'bg-primary-foreground/20' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {group.items.length} {group.items.length === 1 ? 'slot' : 'slots'}
              </span>
            </button>
          );
        })}
      </div>

      {activeGroup && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">
            {friendlySlotDate(activeGroup.date)} · {activeGroup.items.length}{' '}
            {activeGroup.items.length === 1 ? 'available time' : 'available times'} · Bangladesh
            Standard Time
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {activeGroup.items.map((slot) => {
              const ModeIcon = slot.mode === 'Online' ? Video : MapPin;
              return (
                <Button
                  key={slot._id}
                  type="button"
                  variant="outline"
                  onClick={() => onSelectSlot(slot)}
                  className="h-auto w-full items-start justify-between gap-3 rounded-lg px-3.5 py-3 text-left whitespace-normal hover:border-primary/45 hover:bg-secondary/50"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Clock className="size-3.5 text-primary" aria-hidden="true" />
                      {formatSlotTime(slot.startTime)}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      until {formatSlotTime(slot.endTime)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                      <ModeIcon className="size-3" aria-hidden="true" />
                      {slot.mode}
                    </span>
                    <span className="text-xs font-bold text-primary">
                      {formatBDT(slot.fee)}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
