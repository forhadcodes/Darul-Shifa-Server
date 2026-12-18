export interface DoctorSummary {
  _id: string;
  name: string;
  bio?: string;
  image?: string | null;
  avatar?: string;
  department?: string;
  specialtyTags?: string[];
  city?: string;
  consultationFee: number;
  clinicAffiliation?: string;
  registrationNumber?: string;
  rating: number;
  isVerified: boolean;
}
