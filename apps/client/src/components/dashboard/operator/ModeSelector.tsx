'use client';

import { MapPin, Video } from 'lucide-react';
import type { Mode } from '@darul-shifa/shared';
import { cn } from '@/lib/utils';

const MODE_OPTIONS: Array<{ value: Mode; label: string; icon: typeof MapPin }> = [
  { value: 'In-Person', label: 'In-Person', icon: MapPin },
  { value: 'Online', label: 'Online', icon: Video },
];

export interface ModeSelectorProps {
  value: Mode;
  onChange: (mode: Mode) => void;
  disabled?: boolean;
  /** Prefix for element ids so multiple forms on one page stay unique. */
  idPrefix?: string;
}

/** Compact two-option consultation mode picker shared by slot create/edit forms. */
export function ModeSelector({
  value,
  onChange,
  disabled = false,
  idPrefix = 'slot-mode',
}: ModeSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Consultation mode">
      {MODE_OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            id={`${idPrefix}-${option.value.toLowerCase()}`}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
              selected
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:border-primary/35 hover:text-foreground',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
