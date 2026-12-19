import type { AppointmentStatus, Attendance, Mode, PaymentStatus } from '@darul-shifa/shared';
import type { DoctorSummary } from './doctor';
import type { PaymentRecord } from './payment';

export interface AppointmentDoctorInfo {
  name?: string;
  image?: string | null;
  avatar?: string;
  email?: string;
  registrationNumber?: string;
  clinicAffiliation?: string;
  department?: string;
  rating?: number;
}

export interface PatientAppointment {
  _id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:00 - 09:30"
  fee: number; // BDT
  mode: Mode;
  symptoms?: string;
  status: AppointmentStatus;
  attendance: Attendance;
  prescription?: string;
  consultationNotes?: string;
  paymentStatus: PaymentStatus;
  createdAt?: string;
  updatedAt?: string;
  doctor?: AppointmentDoctorInfo | null;
}

export interface AppointmentListResponse {
  success: boolean;
  data: PatientAppointment[];
}

export interface PaymentListResponse {
  success: boolean;
  data: PaymentRecord[];
}

export interface WishlistResponse {
  success: boolean;
  data: DoctorSummary[];
}
