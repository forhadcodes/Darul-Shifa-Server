import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import { releaseSlot } from '../repositories/slot.repo.ts';
import { bookAppointment } from '../services/booking.service.ts';
import { appointmentIdParam, createAppointmentSchema } from '../validators/appointment.validator.ts';

function currentUserId(req: { user?: { id?: string } }): ObjectId {
  try {
    return new ObjectId(req.user?.id ?? '');
  } catch {
    throw new ApiError(401, 'Invalid token subject');
  }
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
