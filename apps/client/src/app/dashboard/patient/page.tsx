import type { Metadata } from 'next';
import { PatientDashboardView } from '@/components/dashboard/patient/PatientDashboardView';

export const metadata: Metadata = {
  title: 'Patient Dashboard',
  description:
    'Manage your Darul Shifa appointments, prescriptions, saved doctors and Stripe payment receipts in Bangladeshi Taka.',
};

export default function PatientDashboardPage() {
  return <PatientDashboardView />;
}
