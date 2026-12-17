import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import { releaseSlot } from '../repositories/slot.repo.ts';
import { bookAppointment } from '../services/booking.service.ts';
import {
  appointmentIdParam,
  attendanceUpdateSchema,
  createAppointmentSchema,
  prescriptionUpdateSchema,
  statusUpdateSchema,
} from '../validators/appointment.validator.ts';

const ALLOWED_STATUS_TRANSITIONS: Record<string, readonly string[]> = {
  Pending: ['Confirmed'],
  Confirmed: ['In-Progress'],
  'In-Progress': ['Completed'],
};

function currentUserId(req: { user?: { id?: string } }): ObjectId {
  try {
    return new ObjectId(req.user?.id ?? '');
  } catch {
    throw new ApiError(401, 'Invalid token subject');
  }
}

async function findOwnedDoctorAppointment(rawId: unknown, doctorId: ObjectId) {
  const { id } = appointmentIdParam.parse(rawId);
  const appointmentId = new ObjectId(id);
  const appointment = await appointmentRepo.findAppointmentById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.doctorId.equals(doctorId)) throw new ApiError(403, 'Not your appointment');
  return { appointmentId, appointment };
}

export const createAppointmentHandler = asyncHandler(async (req, res) => {
  const body = createAppointmentSchema.parse(req.body);
  const appointment = await bookAppointment(currentUserId(req), body);
  res.status(201).json({ success: true, data: appointment });
});

export const listMyAppointmentsHandler = asyncHandler(async (req, res) => {
  const id = currentUserId(req);
  const role = req.user?.role;
  const data = role === 'operator'
    ? await appointmentRepo.listForDoctor(id)
    : await appointmentRepo.listForPatient(id);
  res.json({ success: true, data });
});

export const cancelAppointmentHandler = asyncHandler(async (req, res) => {
  const { id } = appointmentIdParam.parse(req.params);
  const patientId = currentUserId(req);
  const slotId = new ObjectId(id);

  const appointment = await appointmentRepo.findAppointmentById(slotId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.patientId.equals(patientId)) throw new ApiError(403, 'Not your appointment');
  if (appointment.status !== 'Pending') throw new ApiError(409, 'Only Pending appointments can be cancelled');

  const cancelled = await appointmentRepo.cancelPendingAppointment(slotId, patientId);
  if (!cancelled) throw new ApiError(409, 'Appointment could not be cancelled');
  await releaseSlot(appointment.slotId);

  res.json({ success: true, data: cancelled });
});

export const updateAppointmentStatusHandler = asyncHandler(async (req, res) => {
  const doctorId = currentUserId(req);
  const { appointmentId, appointment } = await findOwnedDoctorAppointment(req.params, doctorId);
  const { status } = statusUpdateSchema.parse(req.body);

  const allowed = ALLOWED_STATUS_TRANSITIONS[appointment.status] ?? [];
  if (!allowed.includes(status)) {
    throw new ApiError(409, `Cannot transition appointment from ${appointment.status} to ${status}`);
  }

  const updated = await appointmentRepo.updateAppointmentStatus(appointmentId, doctorId, status);
  if (!updated) throw new ApiError(404, 'Appointment not found');

  res.json({ success: true, data: updated });
});

export const updateAppointmentAttendanceHandler = asyncHandler(async (req, res) => {
  const doctorId = currentUserId(req);
  const { appointmentId, appointment } = await findOwnedDoctorAppointment(req.params, doctorId);
  if (appointment.status === 'Cancelled') {
    throw new ApiError(409, 'Cannot mark attendance for a cancelled appointment');
  }

  const { attendance } = attendanceUpdateSchema.parse(req.body);
  const updated = await appointmentRepo.updateAppointmentAttendance(appointmentId, doctorId, attendance);
  if (!updated) throw new ApiError(404, 'Appointment not found');

  res.json({ success: true, data: updated });
});

export const updateAppointmentPrescriptionHandler = asyncHandler(async (req, res) => {
  const doctorId = currentUserId(req);
  const { appointmentId, appointment } = await findOwnedDoctorAppointment(req.params, doctorId);
  if (appointment.status === 'Cancelled') {
    throw new ApiError(409, 'Cannot save prescription for a cancelled appointment');
  }

  const { prescription, consultationNotes } = prescriptionUpdateSchema.parse(req.body);
  const updated = await appointmentRepo.updateAppointmentPrescription(
    appointmentId,
    doctorId,
    prescription,
    consultationNotes,
  );
  if (!updated) throw new ApiError(404, 'Appointment not found');

  res.json({ success: true, data: updated });
});
