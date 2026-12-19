import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import {
  deleteSlot,
  findSlotById,
  hasActiveAppointment,
  hasOverlap,
  insertSlot,
  listAvailableSlotsByDoctor,
  listSlotsByDoctor,
  updateSlot,
} from '../repositories/slot.repo.ts';
import type { SlotDoc } from '../types/index.ts';
import { createSlotSchema, doctorIdParam, slotIdParam, updateSlotSchema } from '../validators/slot.validator.ts';

function parseId(value: string): ObjectId {
  try {
    return new ObjectId(value);
  } catch {
    throw new ApiError(400, 'Invalid slot id');
  }
}

export const createSlotHandler = asyncHandler(async (req, res) => {
  const body = createSlotSchema.parse(req.body);
  const doctor = req.doctor;
  if (!doctor?._id) throw new ApiError(403, 'Verified operator account required');

  const interval = { doctorId: doctor._id, date: body.date, startTime: body.startTime, endTime: body.endTime };
  if (await hasOverlap(interval)) throw new ApiError(409, 'Slot overlaps an existing slot');

  const now = new Date();
  const slot: SlotDoc = {
    doctorId: doctor._id,
    doctorName: doctor.name,
    clinicAffiliation: doctor.clinicAffiliation,
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
    fee: body.fee,
    mode: body.mode,
    status: 'available',
    createdAt: now,
    updatedAt: now,
  };

  res.status(201).json({ success: true, data: await insertSlot(slot) });
});

export const updateSlotHandler = asyncHandler(async (req, res) => {
  const { id } = slotIdParam.parse(req.params);
  const body = updateSlotSchema.parse(req.body);
  const doctor = req.doctor;
  if (!doctor?._id) throw new ApiError(403, 'Verified operator account required');

  const slotId = parseId(id);
  const slot = await findSlotById(slotId);
  if (!slot) throw new ApiError(404, 'Slot not found');
  if (!slot.doctorId.equals(doctor._id)) throw new ApiError(403, 'Not your slot');
  if (slot.status === 'booked' || (await hasActiveAppointment(slotId))) {
    throw new ApiError(409, 'Booked slots cannot be edited');
  }

  const next = { ...slot, ...body };
  if (
    next.startTime !== slot.startTime ||
    next.endTime !== slot.endTime ||
    next.date !== slot.date
  ) {
    if (await hasOverlap({ doctorId: doctor._id, date: next.date, startTime: next.startTime, endTime: next.endTime, excludeId: slotId })) {
      throw new ApiError(409, 'Slot overlaps an existing slot');
    }
  }

  const updated = await updateSlot(slotId, body);
  res.json({ success: true, data: updated });
});

export const deleteSlotHandler = asyncHandler(async (req, res) => {
  const { id } = slotIdParam.parse(req.params);
  const doctor = req.doctor;
  if (!doctor?._id) throw new ApiError(403, 'Verified operator account required');

  const slotId = parseId(id);
  const slot = await findSlotById(slotId);
  if (!slot) throw new ApiError(404, 'Slot not found');
  if (!slot.doctorId.equals(doctor._id)) throw new ApiError(403, 'Not your slot');
  if (slot.status === 'booked' || (await hasActiveAppointment(slotId))) {
    throw new ApiError(409, 'Booked slots cannot be deleted');
  }

  await deleteSlot(slotId);
  res.json({ success: true, message: 'Slot deleted' });
});

export const listMySlotsHandler = asyncHandler(async (req, res) => {
  const doctor = req.doctor;
  if (!doctor?._id) throw new ApiError(403, 'Verified operator account required');
  const slots = await listSlotsByDoctor(doctor._id);
  res.json({ success: true, data: slots });
});

export const listSlotsByDoctorHandler = asyncHandler(async (req, res) => {
  const { id } = doctorIdParam.parse(req.params);
  const slots = await listAvailableSlotsByDoctor(parseId(id));

  const grouped: Record<string, SlotDoc[]> = {};
  for (const slot of slots) {
    (grouped[slot.date] ??= []).push(slot);
  }
  res.json({ success: true, data: grouped });
});
