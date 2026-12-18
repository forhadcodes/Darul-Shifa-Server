import { PortalPlaceholder } from '@/components/auth/PortalPlaceholder';

export default function OperatorDashboardPage() {
  return (
    <PortalPlaceholder
      allowedRoles={['operator']}
      title="Doctor & clinic dashboard"
      description="Your clinic workspace is active. Doctor and clinic accounts are protected by role-based guards."
      highlights={[
        'Publish available chamber slots and BDT consultation fees once admin verification is complete.',
        'Manage your patient queue: confirm visits, mark attendance and add consultation notes.',
        'Review monthly revenue, booking volume and patient ratings.',
      ]}
    />
  );
}
