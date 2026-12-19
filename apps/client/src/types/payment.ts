import type { AppointmentStatus, Mode, PaymentStatus } from '@darul-shifa/shared';

export interface PaymentRecord {
  _id?: string;
  tranId: string;
  bookingRef: string;
  patientId: string;
  doctorId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  sessionId?: string;
  paymentIntentId?: string;
  paidAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReceiptAppointment {
  id: string;
  date: string;
  timeSlot: string;
  mode: Mode;
  status: AppointmentStatus;
}

export interface ReceiptDoctor {
  id: string;
  name: string;
  registrationNumber: string | null;
  department: string | null;
  clinicAffiliation: string | null;
}

export interface ReceiptPatient {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}

export interface PaymentReceipt {
  tranId: string;
  bookingRef: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt?: string;
  appointment: ReceiptAppointment | null;
  doctor: ReceiptDoctor | null;
  patient: ReceiptPatient | null;
}

export interface VerifyPaymentResponse {
  success: boolean;
  data: {
    payment: PaymentRecord;
    receipt: PaymentReceipt;
  };
}

export interface CancelPaymentResponse {
  success: boolean;
  data: {
    payment: PaymentRecord;
    receipt: PaymentReceipt;
  };
}
