import type { AppointmentStatus } from '@darul-shifa/shared';
import { ObjectId } from 'mongodb';
import type { Request } from 'express';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import { markSlotBooked } from '../repositories/slot.repo.ts';
import type { AppointmentDoc } from '../types/index.ts';
import {
  appointmentIdParam,
  attendanceUpdateSchema,
  prescriptionUpdateSchema,
  statusUpdateSchema,
} from '../validators/appointment.validator.ts';

const NEXT_STATUS: Partial<Record<AppointmentStatus, AppointmentStatus>> = {
  Pending: 'Confirmed',
  Confirmed: 'In-Progress',
  'In-Progress': 'Completed',
};

function parseId(value: string): ObjectId {
  try {
    return new ObjectId(value);
  } catch {
    throw new ApiError(400, 'Invalid appointment id');
  }
}

async function ownedAppointment(req: Request, id: ObjectId): Promise<AppointmentDoc> {
  const doctor = req.doctor;
  if (!doctor?._id) throw new ApiError(403, 'Verified operator account required');

  const appointment = await appointmentRepo.findAppointmentById(id);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.doctorId.equals(doctor._id)) throw new ApiError(403, 'Not your appointment');
  return appointment;
}

export const updateStatusHandler = asyncHandler(async (req, res) => {
  const { id } = appointmentIdParam.parse(req.params);
  const { status } = statusUpdateSchema.parse(req.body);
  const appointmentId = parseId(id);
  const appointment = await ownedAppointment(req, appointmentId);
  const doctorId = req.doctor!._id!;

  if (NEXT_STATUS[appointment.status] !== status) {
    throw new ApiError(409, `Cannot move from ${appointment.status} to ${status}`);
  }

  const updated = await appointmentRepo.updateAppointmentStatus(appointmentId, doctorId, status);
  if (status === 'Confirmed') await markSlotBooked(appointment.slotId);

  res.json({ success: true, data: updated });
});

export const updateAttendanceHandler = asyncHandler(async (req, res) => {
  const { id } = appointmentIdParam.parse(req.params);
  const { attendance } = attendanceUpdateSchema.parse(req.body);
  const appointmentId = parseId(id);
  const appointment = await ownedAppointment(req, appointmentId);

  if (!['Confirmed', 'In-Progress', 'Completed'].includes(appointment.status)) {
    throw new ApiError(409, 'Attendance can only be marked after confirmation');
  }

  const updated = await appointmentRepo.updateAppointmentAttendance(
    appointmentId,
    req.doctor!._id!,
    attendance,
  );
  res.json({ success: true, data: updated });
});

export const updatePrescriptionHandler = asyncHandler(async (req, res) => {
  const { id } = appointmentIdParam.parse(req.params);
  const { prescription, consultationNotes } = prescriptionUpdateSchema.parse(req.body);
  const appointmentId = parseId(id);
  const appointment = await ownedAppointment(req, appointmentId);

  if (!['In-Progress', 'Completed'].includes(appointment.status)) {
    throw new ApiError(409, 'Prescription can only be added during or after consultation');
  }

  const updated = await appointmentRepo.updateAppointmentPrescription(
    appointmentId,
    req.doctor!._id!,
    prescription,
    consultationNotes,
  );
  res.json({ success: true, data: updated });
});
