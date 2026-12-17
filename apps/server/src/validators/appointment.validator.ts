import { mode, objectId } from '@darul-shifa/shared';
import { z } from 'zod';

export const createAppointmentSchema = z.object({
  slotId: objectId,
  symptoms: z.string().trim().max(1000).optional(),
  mode,
});

export const appointmentIdParam = z.object({ id: objectId });
