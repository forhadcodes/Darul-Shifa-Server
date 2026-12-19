import type { Mode, SlotStatus } from '@darul-shifa/shared';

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

export interface DoctorReview {
  _id: string;
  patientId: string;
  doctorId: string;
  appointmentId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DoctorSlot {
  _id: string;
  doctorId: string;
  doctorName: string;
  clinicAffiliation?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24-hour)
  endTime: string; // HH:MM (24-hour)
  fee: number; // BDT
  mode: Mode;
  status: SlotStatus;
  holdUntil?: string;
}

export interface DoctorProfile extends DoctorSummary {
  reviews: DoctorReview[];
  upcomingSlots: DoctorSlot[];
}
