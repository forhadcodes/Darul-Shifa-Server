import type { Metadata } from 'next';
import { DoctorProfileView } from '@/components/doctors/DoctorProfileView';
import { api } from '@/lib/api';
import type { DoctorProfile } from '@/types/doctor';

type DoctorProfilePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: DoctorProfilePageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const res = await api.get<{ success: boolean; data: DoctorProfile }>(
      `/doctors/${id}`,
      { auth: false, cache: 'no-store' },
    );
    const doctor = res.data;
    const title = `${doctor.name} — ${doctor.department ?? 'Specialist'}`;
    const rawDescription =
      doctor.bio ||
      `Book a consultation with ${doctor.name}${
        doctor.clinicAffiliation ? ` at ${doctor.clinicAffiliation}` : ''
      } — BMDC verified, fee ${doctor.consultationFee} BDT.`;
    const description =
      rawDescription.length > 160 ? `${rawDescription.slice(0, 157).trim()}…` : rawDescription;

    return {
      title,
      description,
      openGraph: { title, description },
    };
  } catch {
    return { title: 'Doctor Profile' };
  }
}

export default async function DoctorProfilePage({ params }: DoctorProfilePageProps) {
  const { id } = await params;
  return <DoctorProfileView doctorId={id} />;
}
