import { type Filter, ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { AppointmentDoc, UserDoc } from '../types/index.ts';

const ACTIVE_STATUSES = ['Pending', 'Confirmed', 'In-Progress'] as const;

export type AppointmentWithPerson = AppointmentDoc & {
  doctor?: Partial<UserDoc> | null;
  patient?: Partial<UserDoc> | null;
};

export async function findActiveBySlot(slotId: ObjectId): Promise<AppointmentDoc | null> {
  return collections.appointments().findOne({
    slotId,
    status: { $in: [...ACTIVE_STATUSES] },
  } as Filter<AppointmentDoc>);
}

export async function findConfirmedForDoctorDate(
  doctorId: ObjectId,
  date: string,
  slotId: ObjectId,
): Promise<AppointmentDoc | null> {
  return collections.appointments().findOne({
    doctorId,
    date,
    slotId,
    status: 'Confirmed',
  } as Filter<AppointmentDoc>);
}

export async function insertAppointment(appointment: AppointmentDoc): Promise<AppointmentDoc> {
  await collections.appointments().insertOne(appointment);
  return appointment;
}

export async function findAppointmentById(id: ObjectId): Promise<AppointmentDoc | null> {
  return collections.appointments().findOne({ _id: id });
}

export async function cancelPendingAppointment(
  id: ObjectId,
  patientId: ObjectId,
): Promise<AppointmentDoc | null> {
  return collections.appointments().findOneAndUpdate(
    { _id: id, patientId, status: 'Pending' },
    { $set: { status: 'Cancelled', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

const PERSON_FIELDS = {
  name: 1,
  image: 1,
  avatar: 1,
  registrationNumber: 1,
  clinicAffiliation: 1,
  department: 1,
  rating: 1,
  email: 1,
  phone: 1,
};

async function attachPeople(
  appointments: AppointmentDoc[],
  field: 'doctorId' | 'patientId',
  output: 'doctor' | 'patient',
): Promise<AppointmentWithPerson[]> {
  const ids = [...new Set(appointments.map((a) => a[field].toHexString()))].map((id) => new ObjectId(id));
  const people = await collections.users().find({ _id: { $in: ids } }, { projection: PERSON_FIELDS }).toArray();
  const byId = new Map(people.map((p) => [p._id?.toHexString(), p]));

  return appointments.map((appointment) => ({
    ...appointment,
    [output]: byId.get(appointment[field].toHexString()) ?? null,
  }));
}

export async function listForPatient(patientId: ObjectId): Promise<AppointmentWithPerson[]> {
  const appointments = await collections
    .appointments()
    .find({ patientId })
    .sort({ createdAt: -1 })
    .toArray();
  return attachPeople(appointments, 'doctorId', 'doctor');
}

export async function listForDoctor(doctorId: ObjectId): Promise<AppointmentWithPerson[]> {
  const appointments = await collections
    .appointments()
    .find({ doctorId })
    .sort({ date: 1, timeSlot: 1 })
    .toArray();
  return attachPeople(appointments, 'patientId', 'patient');
}

export async function updateAppointmentStatus(
  id: ObjectId,
  doctorId: ObjectId,
  status: 'Confirmed' | 'In-Progress' | 'Completed',
): Promise<AppointmentDoc | null> {
  return collections.appointments().findOneAndUpdate(
    { _id: id, doctorId },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function updateAppointmentAttendance(
  id: ObjectId,
  doctorId: ObjectId,
  attendance: 'Present' | 'No-Show',
): Promise<AppointmentDoc | null> {
  return collections.appointments().findOneAndUpdate(
    { _id: id, doctorId },
    { $set: { attendance, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function updateAppointmentPrescription(
  id: ObjectId,
  doctorId: ObjectId,
  prescription: string,
  consultationNotes?: string,
): Promise<AppointmentDoc | null> {
  const changes: Partial<AppointmentDoc> = { prescription, updatedAt: new Date() };
  if (consultationNotes !== undefined) changes.consultationNotes = consultationNotes;
  return collections.appointments().findOneAndUpdate(
    { _id: id, doctorId },
    { $set: changes },
    { returnDocument: 'after' },
  );
}

export async function confirmPaidAppointment(id: ObjectId): Promise<AppointmentDoc | null> {
  const confirmed = await collections.appointments().findOneAndUpdate(
    { _id: id, status: 'Pending' },
    { $set: { status: 'Confirmed', paymentStatus: 'Paid', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (confirmed) return confirmed;

  // Never resurrect a Cancelled booking; still mark already-active visits as Paid.
  return collections.appointments().findOneAndUpdate(
    { _id: id, status: { $ne: 'Cancelled' } },
    { $set: { paymentStatus: 'Paid', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function updateAppointmentPaymentStatus(
  id: ObjectId,
  paymentStatus: 'Failed' | 'Cancelled',
): Promise<AppointmentDoc | null> {
  return collections.appointments().findOneAndUpdate(
    { _id: id, paymentStatus: { $ne: 'Paid' } },
    { $set: { paymentStatus, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function listCompletedByPatientAndDoctor(
  patientId: ObjectId,
  doctorId: ObjectId,
): Promise<AppointmentDoc[]> {
  return collections
    .appointments()
    .find({ patientId, doctorId, status: 'Completed' })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function listAllBookingsForAdmin(): Promise<AppointmentWithPerson[]> {
  const appointments = await collections.appointments().find({}).sort({ createdAt: -1 }).toArray();
  const withPatients = await attachPeople(appointments, 'patientId', 'patient');
  const withDoctors = await attachPeople(appointments, 'doctorId', 'doctor');
  return withPatients.map((item, idx) => ({
    ...item,
    doctor: withDoctors[idx]?.doctor ?? null,
  }));
}
