import { PortalPlaceholder } from '@/components/auth/PortalPlaceholder';

export default function AdminDashboardPage() {
  return (
    <PortalPlaceholder
      allowedRoles={['admin']}
      title="Admin dashboard"
      description="You are signed in with administrator access. This area is restricted to admin accounts only."
      highlights={[
        'Review doctor and clinic verification requests, BMDC registration numbers and licenses.',
        'Manage users, suspend accounts, adjust roles and curate the department list.',
        'Monitor platform revenue, active appointments and top specialties.',
      ]}
    />
  );
}
