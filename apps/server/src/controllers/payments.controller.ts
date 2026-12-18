import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as paymentRepo from '../repositories/payment.repo.ts';
import * as paymentService from '../services/payment.service.ts';
import {
  cancelPaymentSchema,
  initPaymentSchema,
  tranIdParamSchema,
  verifyPaymentQuerySchema,
} from '../validators/payment.validator.ts';

function currentUserId(req: { user?: { id?: string } }): ObjectId {
  try {
    return new ObjectId(req.user?.id ?? '');
  } catch {
    throw new ApiError(401, 'Invalid token subject');
  }
}

export const initPaymentHandler = asyncHandler(async (req, res) => {
  const { appointmentId } = initPaymentSchema.parse(req.body);
  const data = await paymentService.initPayment(currentUserId(req), new ObjectId(appointmentId));
  res.status(201).json({ success: true, data });
});

export const verifyPaymentHandler = asyncHandler(async (req, res) => {
  const { session_id } = verifyPaymentQuerySchema.parse(req.query);
  const data = await paymentService.verifyPaymentSession(currentUserId(req), session_id);
  res.json({ success: true, data });
});

export const cancelPaymentHandler = asyncHandler(async (req, res) => {
  const body = cancelPaymentSchema.parse(req.body);
  const data = await paymentService.cancelPaymentSession(currentUserId(req), {
    tranId: body.tranId,
    sessionId: body.session_id,
  });
  res.json({ success: true, data });
});

export const listMyPaymentsHandler = asyncHandler(async (req, res) => {
  const data = await paymentRepo.listPaymentsForPatient(currentUserId(req));
  res.json({ success: true, data });
});

export const getPaymentReceiptHandler = asyncHandler(async (req, res) => {
  const { tranId } = tranIdParamSchema.parse(req.params);
  const data = await paymentService.getReceiptByTranId(
    tranId,
    currentUserId(req),
    req.user?.role ?? 'user',
  );
  res.json({ success: true, data });
});
