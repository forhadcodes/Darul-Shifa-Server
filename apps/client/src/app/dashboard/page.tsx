'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  AuthHydrationScreen,
  RequireAuth,
  dashboardPathForRole,
  useAuth,
} from '@/components/auth/AuthProvider';

function DashboardRoleRedirect() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    router.replace(dashboardPathForRole(user.role));
  }, [user, router]);

  return <AuthHydrationScreen label="Taking you to your dashboard…" />;
}

/** Shared post-login destination: sends each role to its own dashboard. */
export default function DashboardIndexPage() {
  return (
    <RequireAuth>
      <DashboardRoleRedirect />
    </RequireAuth>
  );
}
