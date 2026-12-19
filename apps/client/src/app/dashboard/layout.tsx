import type { ReactNode } from 'react';
import { RequireAuth } from '@/components/auth/AuthProvider';
import { DashboardShell } from '@/components/dashboard/DashboardShell';

/** Reload-safe guard + role sidebar for every `/dashboard/*` route. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <DashboardShell>{children}</DashboardShell>
    </RequireAuth>
  );
}
