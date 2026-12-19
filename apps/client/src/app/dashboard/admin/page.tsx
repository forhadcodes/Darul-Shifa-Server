import type { Metadata } from 'next';
import { AdminDashboardView } from '@/components/dashboard/admin/AdminDashboardView';

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  description:
    'Verify doctors, manage users, roles and departments, and monitor bookings, transactions and platform analytics on Darul Shifa.',
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
