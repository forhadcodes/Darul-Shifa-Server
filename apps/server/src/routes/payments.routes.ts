import { Router } from 'express';
import {
  cancelPaymentHandler,
  getPaymentReceiptHandler,
  initPaymentHandler,
  listMyPaymentsHandler,
  verifyPaymentHandler,
} from '../controllers/payments.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const paymentsRouter = Router();
paymentsRouter.post('/api/payments/init', verifyToken, requireRole('user'), initPaymentHandler);
paymentsRouter.get('/api/payments/verify', verifyToken, requireRole('user'), verifyPaymentHandler);
paymentsRouter.post('/api/payments/cancel', verifyToken, requireRole('user'), cancelPaymentHandler);
paymentsRouter.get('/api/payments/my', verifyToken, requireRole('user'), listMyPaymentsHandler);
paymentsRouter.get('/api/payments/:tranId/receipt', verifyToken, getPaymentReceiptHandler);
