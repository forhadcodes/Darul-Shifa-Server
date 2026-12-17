import { ObjectId } from 'mongodb';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import * as slotRepo from '../repositories/slot.repo.ts';
import type { AppointmentDoc } from '../types/index.ts';

type BookingInput = {
  slotId: string;
  symptoms?: string;
  mode: 'In-Person' | 'Online';
};

/** Holds the slot atomically, guards double-booking, then creates a Pending appointment. */
export async function bookAppointment(patientId: ObjectId, input: BookingInput): Promise<AppointmentDoc> {
  const slotId = new ObjectId(input.slotId);
  const slot = await slotRepo.findSlotById(slotId);
  if (!slot?._id) throw new ApiError(404, 'Slot not found');
  if (slot.status !== 'available') throw new ApiError(409, 'Slot is not available');

  const held = await slotRepo.holdSlot(slotId);
  if (!held) throw new ApiError(409, 'Slot was just booked by another patient');

  try {
    if (await appointmentRepo.findActiveBySlot(slotId)) {
      throw new ApiError(409, 'Slot already has an active booking');
    }
    if (await appointmentRepo.findConfirmedForDoctorDate(slot.doctorId, slot.date, slotId)) {
      throw new ApiError(409, 'Doctor already has a confirmed booking at this time');
    }

    const now = new Date();
    const appointment: AppointmentDoc = {
      patientId,
      doctorId: slot.doctorId,
      slotId,
      date: slot.date,
      timeSlot: `${slot.startTime} - ${slot.endTime}`,
      fee: slot.fee,
      mode: input.mode,
      symptoms: input.symptoms,
      status: 'Pending',
      attendance: 'Unmarked',
      paymentStatus: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    return await appointmentRepo.insertAppointment(appointment);
  } catch (err) {
    // Release the hold on every failure, including a unique-index collision.
    await slotRepo.releaseSlot(slotId);
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000) {
      throw new ApiError(409, 'Slot already has an active booking');
    }
    throw err;
  }
}
