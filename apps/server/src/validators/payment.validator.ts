import { objectId } from '@darul-shifa/shared';
import { z } from 'zod';

export const initPaymentSchema = z.object({
  appointmentId: objectId,
});

export const verifyPaymentQuerySchema = z.object({
  session_id: z.string().trim().min(1, 'session_id is required'),
});

export const cancelPaymentSchema = z
  .object({
    tranId: z.string().trim().min(1, 'tranId cannot be empty').optional(),
    session_id: z.string().trim().min(1, 'session_id cannot be empty').optional(),
  })
  .refine((value) => Boolean(value.tranId || value.session_id), {
    message: 'tranId or session_id is required',
  });

export const tranIdParamSchema = z.object({
  tranId: z.string().trim().min(1, 'tranId is required'),
});
