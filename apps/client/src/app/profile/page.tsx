import { PortalPlaceholder } from '@/components/auth/PortalPlaceholder';

export default function ProfilePage() {
  return (
    <PortalPlaceholder
      title="Your profile"
      description="Your account details are available to every signed-in role. Profile editing arrives in an upcoming step."
      highlights={[
        'Update your name, phone number, bio and profile image URL.',
        'Doctors and clinics can add BMDC registration, clinic affiliation and license documents.',
        'Admin verification status stays in sync with your secure session claims.',
      ]}
    />
  );
}
