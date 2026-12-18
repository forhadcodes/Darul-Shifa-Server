import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import type Stripe from 'stripe';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import * as paymentRepo from '../repositories/payment.repo.ts';
import { markSlotBooked } from '../repositories/slot.repo.ts';
import { findUserById } from '../repositories/user.repo.ts';
import type { PaymentDoc } from '../types/index.ts';
import * as stripeService from './stripe.service.ts';

function generateTranId(): string {
  return `DS-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function buildReceipt(payment: PaymentDoc) {
  const appointmentId = ObjectId.isValid(payment.bookingRef) ? new ObjectId(payment.bookingRef) : null;
  const [appointment, doctor, patient] = await Promise.all([
    appointmentId ? appointmentRepo.findAppointmentById(appointmentId) : Promise.resolve(null),
    findUserById(payment.doctorId),
    findUserById(payment.patientId),
  ]);

  return {
    tranId: payment.tranId,
    bookingRef: payment.bookingRef,
    amount: payment.amount,
    currency: payment.currency.toUpperCase(),
    status: payment.status,
    paidAt: payment.paidAt ?? null,
    createdAt: payment.createdAt,
    appointment: appointment
      ? {
          id: appointment._id?.toHexString(),
          date: appointment.date,
          timeSlot: appointment.timeSlot,
          mode: appointment.mode,
          status: appointment.status,
        }
      : null,
    doctor: doctor
      ? {
          id: doctor._id?.toHexString(),
          name: doctor.name,
          registrationNumber: doctor.registrationNumber ?? null,
          department: doctor.department ?? null,
          clinicAffiliation: doctor.clinicAffiliation ?? null,
        }
      : null,
    patient: patient
      ? {
          id: patient._id?.toHexString(),
          name: patient.name,
          email: patient.email,
          phone: patient.phone ?? null,
        }
      : null,
  };
}

function getPaymentIntentId(session: Stripe.Checkout.Session): string | undefined {
  if (typeof session.payment_intent === 'string') return session.payment_intent;
  return session.payment_intent?.id;
}

async function ensurePaidFulfilled(payment: PaymentDoc): Promise<void> {
  if (payment.status !== 'Paid' || !ObjectId.isValid(payment.bookingRef)) return;
  const appointment = await appointmentRepo.confirmPaidAppointment(new ObjectId(payment.bookingRef));
  if (appointment) {
    await markSlotBooked(appointment.slotId);
  }
}

export async function finalizePaidSession(sessionId: string, paymentIntentId?: string) {
  const payment = await paymentRepo.markPaymentPaid(sessionId, paymentIntentId);
  if (!payment) return null;
  await ensurePaidFulfilled(payment);
  return payment;
}

async function reconcileCancelledSession(payment: PaymentDoc): Promise<PaymentDoc> {
  if (!payment.sessionId || payment.status === 'Paid') return payment;

  const cancelled = await paymentRepo.markPaymentCancelledBySession(payment.sessionId);
  const updated =
    cancelled ?? (await paymentRepo.findPaymentBySessionId(payment.sessionId)) ?? payment;

  if (updated.status === 'Cancelled' && ObjectId.isValid(updated.bookingRef)) {
    await appointmentRepo.updateAppointmentPaymentStatus(
      new ObjectId(updated.bookingRef),
      'Cancelled',
    );
  }

  return updated;
}

async function syncPaymentWithSession(
  payment: PaymentDoc,
  session: Stripe.Checkout.Session,
): Promise<PaymentDoc> {
  if (session.payment_status === 'paid') {
    const updated = await finalizePaidSession(session.id, getPaymentIntentId(session));
    return updated ?? payment;
  }

  if (session.status === 'expired') {
    return reconcileCancelledSession(payment);
  }

  return payment;
}

export async function initPayment(patientId: ObjectId, appointmentId: ObjectId) {
  const appointment = await appointmentRepo.findAppointmentById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.patientId.equals(patientId)) throw new ApiError(403, 'Not your appointment');
  if (appointment.paymentStatus === 'Paid' || appointment.status !== 'Pending') {
    throw new ApiError(409, 'Appointment is not awaiting payment');
  }

  const bookingRef = appointmentId.toHexString();

  // Reuse an open Checkout Session so repeated init calls cannot charge twice.
  const pending = await paymentRepo.findPendingPaymentByBookingRef(bookingRef);
  if (pending?.sessionId) {
    try {
      const session = await stripeService.retrieveCheckoutSession(pending.sessionId);

      if (session.payment_status === 'paid') {
        await finalizePaidSession(session.id, getPaymentIntentId(session));
        throw new ApiError(409, 'Appointment has already been paid');
      }

      if (session.status === 'open') {
        if (session.url) {
          return { checkoutUrl: session.url, sessionId: session.id, tranId: pending.tranId };
        }
        await stripeService.expireCheckoutSession(session.id);
        await reconcileCancelledSession(pending);
      } else if (session.status === 'expired') {
        await reconcileCancelledSession(pending);
      } else {
        throw new ApiError(409, 'Payment is still processing. Please verify it again shortly.');
      }
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 404) {
        // Session no longer exists in Stripe (for example after a key switch); start fresh.
        await reconcileCancelledSession(pending);
      } else {
        throw err;
      }
    }
  }

  const [doctor, patient] = await Promise.all([
    findUserById(appointment.doctorId),
    findUserById(patientId),
  ]);
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const tranId = generateTranId();
  const { checkoutUrl, sessionId } = await stripeService.createCheckoutSession({
    tranId,
    appointmentId: bookingRef,
    patientId: patientId.toHexString(),
    doctorId: appointment.doctorId.toHexString(),
    patientEmail: patient?.email,
    doctorName: doctor.name,
    department: doctor.department,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    amountBdt: appointment.fee,
  });

  const now = new Date();
  await paymentRepo.insertPayment({
    tranId,
    bookingRef,
    patientId,
    doctorId: appointment.doctorId,
    amount: appointment.fee,
    currency: 'bdt',
    status: 'Pending',
    sessionId,
    createdAt: now,
    updatedAt: now,
  });

  return { checkoutUrl, sessionId, tranId };
}

export async function verifyPaymentSession(patientId: ObjectId, sessionId: string) {
  let payment = await paymentRepo.findPaymentBySessionId(sessionId);
  if (!payment) throw new ApiError(404, 'Payment session not found');
  if (!payment.patientId.equals(patientId)) throw new ApiError(403, 'Not your payment');

  if (payment.status === 'Paid') {
    await ensurePaidFulfilled(payment);
  } else if (payment.status !== 'Cancelled') {
    const session = await stripeService.retrieveCheckoutSession(sessionId);
    payment = await syncPaymentWithSession(payment, session);
  }

  const receipt = await buildReceipt(payment);
  return { payment, receipt };
}

export async function cancelPaymentSession(
  patientId: ObjectId,
  lookup: { tranId?: string; sessionId?: string },
) {
  let payment: PaymentDoc | null = null;
  if (lookup.sessionId) {
    payment = await paymentRepo.findPaymentBySessionId(lookup.sessionId);
  } else if (lookup.tranId) {
    payment = await paymentRepo.findPaymentByTranId(lookup.tranId);
  }
  if (!payment) throw new ApiError(404, 'Payment not found');
  if (!payment.patientId.equals(patientId)) throw new ApiError(403, 'Not your payment');

  if (payment.status === 'Paid') {
    await ensurePaidFulfilled(payment);
  } else if (payment.status !== 'Cancelled' && payment.sessionId) {
    const sessionId = payment.sessionId;
    const session = await stripeService.retrieveCheckoutSession(sessionId);

    if (session.payment_status === 'paid') {
      payment = await syncPaymentWithSession(payment, session);
    } else if (session.status === 'expired') {
      payment = await reconcileCancelledSession(payment);
    } else if (session.status === 'open') {
      const expired = await stripeService.expireCheckoutSession(sessionId);
      if (expired.status === 'expired') {
        payment = await reconcileCancelledSession(payment);
      }
    }
    // A complete-but-unpaid session is still processing; leave it pending for verify.
  }

  const receipt = await buildReceipt(payment);
  return { payment, receipt };
}

export async function getReceiptByTranId(tranId: string, requesterId: ObjectId, role: string) {
  const payment = await paymentRepo.findPaymentByTranId(tranId);
  if (!payment) throw new ApiError(404, 'Payment receipt not found');

  const isOwner = payment.patientId.equals(requesterId) || payment.doctorId.equals(requesterId);
  if (role !== 'admin' && !isOwner) {
    throw new ApiError(403, 'Forbidden');
  }

  return buildReceipt(payment);
}
