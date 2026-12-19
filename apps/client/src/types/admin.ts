import type {
  AppointmentStatus,
  Attendance,
  Mode,
  PaymentStatus,
  Role,
} from '@darul-shifa/shared';

export interface AdminPerson {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  registrationNumber?: string;
  department?: string;
  clinicAffiliation?: string;
}

export interface AdminDoctor {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  avatar?: string;
  bio?: string;
  department?: string;
  specialtyTags?: string[];
  city?: string;
  consultationFee?: number;
  clinicAffiliation?: string;
  registrationNumber?: string;
  licenseDocUrl?: string;
  rating?: number;
  role?: Role;
  isVerified: boolean;
  isSuspended?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  avatar?: string;
  role: Role;
  isVerified?: boolean;
  isSuspended?: boolean;
  department?: string;
  city?: string;
  consultationFee?: number;
  clinicAffiliation?: string;
  registrationNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDepartment {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDepartmentPayload {
  name: string;
  description?: string;
  icon?: string;
  isActive: boolean;
}

export interface AdminBooking {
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
  patient?: AdminPerson | null;
  doctor?: AdminPerson | null;
}

export interface AdminTransaction {
  _id?: string;
  tranId: string;
  bookingRef: string;
  patientId: string;
  doctorId: string;
  amount: number; // BDT
  currency: string;
  status: PaymentStatus;
  sessionId?: string;
  paymentIntentId?: string;
  paidAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  patient?: { name?: string; email?: string; registrationNumber?: string } | null;
  doctor?: { name?: string; email?: string; registrationNumber?: string } | null;
}

export interface AdminListResponse<T> {
  success: boolean;
  data: T[];
}

export interface AdminItemResponse<T> {
  success: boolean;
  data: T;
}
