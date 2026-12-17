import { mode, objectId } from '@darul-shifa/shared';
import { z } from 'zod';

export const createAppointmentSchema = z.object({
  slotId: objectId,
  symptoms: z.string().trim().max(1000).optional(),
  mode,
});

export const appointmentIdParam = z.object({ id: objectId });

export const statusUpdateSchema = z.object({
  status: z.enum(['Confirmed', 'In-Progress', 'Completed']),
});

export const attendanceUpdateSchema = z.object({
  attendance: z.enum(['Present', 'No-Show']),
});

export const prescriptionUpdateSchema = z.object({
  prescription: z.string().trim().min(1).max(5000),
  consultationNotes: z.string().trim().max(5000).optional(),
});
