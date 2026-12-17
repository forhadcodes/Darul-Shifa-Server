import { objectId } from '@darul-shifa/shared';
import { z } from 'zod';

export const initPaymentSchema = z.object({
  appointmentId: objectId,
});

export const verifyPaymentQuerySchema = z.object({
  session_id: z.string().trim().min(1, 'session_id is required'),
});

export const tranIdParamSchema = z.object({
  tranId: z.string().trim().min(1, 'tranId is required'),
});
