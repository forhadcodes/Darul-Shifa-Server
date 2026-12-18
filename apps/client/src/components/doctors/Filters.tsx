'use client';

import type { FormEvent } from 'react';
import { MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface DoctorFilterState {
  q: string;
  department: string;
  location: string;
  minFee: string;
  maxFee: string;
  sort: 'rating' | 'fee_asc' | 'fee_desc';
}

export interface DoctorsFiltersProps {
  value: DoctorFilterState;
  departments: string[];
  onChange: (next: DoctorFilterState) => void;
  onApply: () => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function DoctorsFilters({
  value,
  departments,
  onChange,
  onApply,
  onReset,
  hasActiveFilters,
}: DoctorsFiltersProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
      aria-label="Filter specialists"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
          Filter Specialists
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 text-xs text-muted-foreground hover:text-primary"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-3">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={value.q}
            onChange={(e) => onChange({ ...value, q: e.target.value })}
            placeholder="Name, specialty, or tag"
            aria-label="Search doctor or specialty"
            className="pl-9"
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            value={value.department || 'all'}
            onValueChange={(dept) =>
              onChange({ ...value, department: dept === 'all' ? '' : dept })
            }
          >
            <SelectTrigger className="w-full" aria-label="Filter by department">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="relative lg:col-span-2">
          <MapPin
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={value.location}
            onChange={(e) => onChange({ ...value, location: e.target.value })}
            placeholder="City or clinic"
            aria-label="City or clinic"
            className="pl-9"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 lg:col-span-2">
          <Input
            type="number"
            min={0}
            step={50}
            value={value.minFee}
            onChange={(e) => onChange({ ...value, minFee: e.target.value })}
            placeholder="Min ৳"
            aria-label="Minimum BDT fee"
          />
          <Input
            type="number"
            min={0}
            step={50}
            value={value.maxFee}
            onChange={(e) => onChange({ ...value, maxFee: e.target.value })}
            placeholder="Max ৳"
            aria-label="Maximum BDT fee"
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            value={value.sort}
            onValueChange={(sort) =>
              onChange({
                ...value,
                sort: sort as DoctorFilterState['sort'],
              })
            }
          >
            <SelectTrigger className="w-full" aria-label="Sort specialists">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="fee_asc">Fee: Low to High</SelectItem>
              <SelectItem value="fee_desc">Fee: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-1">
          <Button type="submit" className="w-full">
            Apply
          </Button>
        </div>
      </div>
    </form>
  );
}
