import type { Metadata } from 'next';
import { OperatorDashboardView } from '@/components/dashboard/operator/OperatorDashboardView';

export const metadata: Metadata = {
  title: 'Doctor Dashboard',
  description:
    'Publish chamber slots, manage your patient queue, mark attendance and save prescriptions on Darul Shifa.',
};

export default function OperatorDashboardPage() {
  return <OperatorDashboardView />;
}
