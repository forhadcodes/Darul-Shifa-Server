import express, { Router } from 'express';
import {
  getPaymentReceiptHandler,
  initPaymentHandler,
  listMyPaymentsHandler,
  stripeWebhookHandler,
  verifyPaymentHandler,
} from '../controllers/payments.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const paymentsWebhookRouter = Router();
paymentsWebhookRouter.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhookHandler,
);

export const paymentsRouter = Router();
paymentsRouter.use('/api/payments', verifyToken);
paymentsRouter.post('/api/payments/init', requireRole('user'), initPaymentHandler);
paymentsRouter.get('/api/payments/verify', requireRole('user'), verifyPaymentHandler);
paymentsRouter.get('/api/payments/my', requireRole('user'), listMyPaymentsHandler);
paymentsRouter.get('/api/payments/:tranId/receipt', getPaymentReceiptHandler);
