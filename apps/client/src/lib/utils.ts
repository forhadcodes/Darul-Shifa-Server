import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge conditional class names and resolve Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format an amount stored in BDT (never USD) for display across the portal. */
export function formatBDT(amount: number, options?: { showDecimals?: boolean }): string {
  const formatted = new Intl.NumberFormat('en-BD', {
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
    maximumFractionDigits: options?.showDecimals ? 2 : 0,
  }).format(amount);

  return `৳${formatted}`;
}
