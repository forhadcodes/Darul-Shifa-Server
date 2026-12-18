import { PortalPlaceholder } from '@/components/auth/PortalPlaceholder';

export default function PatientDashboardPage() {
  return (
    <PortalPlaceholder
      allowedRoles={['user']}
      title="Patient dashboard"
      description="Welcome to your care space. Your patient account is signed in and protected across reloads."
      highlights={[
        'Book in-person or online consultations with BMDC-verified specialists across Dhaka.',
        'Track appointment status, prescriptions, consultation notes and Stripe receipts in BDT.',
        'Save doctors to your wishlist for quick follow-up visits.',
      ]}
    />
  );
}
