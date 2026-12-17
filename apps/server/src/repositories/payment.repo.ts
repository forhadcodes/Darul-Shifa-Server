import { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { PaymentDoc } from '../types/index.ts';

export async function insertPayment(payment: PaymentDoc): Promise<PaymentDoc> {
  await collections.payments().insertOne(payment);
  return payment;
}

export async function findPaymentByTranId(tranId: string): Promise<PaymentDoc | null> {
  return collections.payments().findOne({ tranId });
}

export async function findPaymentBySessionId(sessionId: string): Promise<PaymentDoc | null> {
  return collections.payments().findOne({ sessionId });
}

export async function findPaymentByPaymentIntentId(paymentIntentId: string): Promise<PaymentDoc | null> {
  return collections.payments().findOne({ paymentIntentId });
}

export async function listPaymentsForPatient(patientId: ObjectId): Promise<PaymentDoc[]> {
  return collections.payments().find({ patientId }).sort({ createdAt: -1 }).toArray();
}

export async function markPaymentPaid(sessionId: string, paymentIntentId?: string): Promise<PaymentDoc | null> {
  const changes: Partial<PaymentDoc> = {
    status: 'Paid',
    paidAt: new Date(),
    updatedAt: new Date(),
  };
  if (paymentIntentId) changes.paymentIntentId = paymentIntentId;

  return collections.payments().findOneAndUpdate(
    { sessionId },
    { $set: changes },
    { returnDocument: 'after' },
  );
}

export async function markPaymentFailedByIntent(paymentIntentId: string): Promise<PaymentDoc | null> {
  return collections.payments().findOneAndUpdate(
    { paymentIntentId, status: { $ne: 'Paid' } },
    { $set: { status: 'Failed', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function markPaymentCancelledBySession(sessionId: string): Promise<PaymentDoc | null> {
  return collections.payments().findOneAndUpdate(
    { sessionId, status: { $ne: 'Paid' } },
    { $set: { status: 'Cancelled', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}
