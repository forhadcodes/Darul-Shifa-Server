import type {
  AppointmentStatus,
  Attendance,
  Mode,
  PaymentStatus,
  SlotStatus,
} from '@darul-shifa/shared';

export interface OperatorSlot {
  _id: string;
  doctorId: string;
  doctorName: string;
  clinicAffiliation?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24-hour)
  endTime: string; // HH:mm (24-hour)
  fee: number; // BDT
  mode: Mode;
  status: SlotStatus;
  holdUntil?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OperatorPatientInfo {
  name?: string;
  email?: string;
  phone?: string;
  image?: string | null;
  avatar?: string;
}

export interface OperatorAppointment {
  _id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // "HH:mm - HH:mm"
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
  patient?: OperatorPatientInfo | null;
}

export interface OperatorSlotPayload {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: Mode;
}

export interface SlotListResponse {
  success: boolean;
  data: OperatorSlot[];
}

export interface OperatorAppointmentListResponse {
  success: boolean;
  data: OperatorAppointment[];
}

export type OperatorStatusTarget = 'Confirmed' | 'In-Progress' | 'Completed';
export type OperatorAttendanceValue = 'Present' | 'No-Show';
