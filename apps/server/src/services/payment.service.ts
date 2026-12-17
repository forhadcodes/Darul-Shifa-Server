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

export async function initPayment(patientId: ObjectId, appointmentId: ObjectId) {
  const appointment = await appointmentRepo.findAppointmentById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.patientId.equals(patientId)) throw new ApiError(403, 'Not your appointment');
  if (appointment.paymentStatus === 'Paid' || appointment.status !== 'Pending') {
    throw new ApiError(409, 'Appointment is not awaiting payment');
  }

  const [doctor, patient] = await Promise.all([
    findUserById(appointment.doctorId),
    findUserById(patientId),
  ]);
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const tranId = generateTranId();
  const { checkoutUrl, sessionId } = await stripeService.createCheckoutSession({
    tranId,
    appointmentId: appointmentId.toHexString(),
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
    bookingRef: appointmentId.toHexString(),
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

export async function finalizePaidSession(sessionId: string, paymentIntentId?: string) {
  const payment = await paymentRepo.markPaymentPaid(sessionId, paymentIntentId);
  if (!payment) return null;

  if (ObjectId.isValid(payment.bookingRef)) {
    const appointment = await appointmentRepo.confirmPaidAppointment(new ObjectId(payment.bookingRef));
    if (appointment) {
      await markSlotBooked(appointment.slotId);
    }
  }

  return payment;
}

export async function verifyPaymentSession(patientId: ObjectId, sessionId: string) {
  let payment = await paymentRepo.findPaymentBySessionId(sessionId);
  if (!payment) throw new ApiError(404, 'Payment session not found');
  if (!payment.patientId.equals(patientId)) throw new ApiError(403, 'Not your payment');

  if (payment.status !== 'Paid') {
    const session = await stripeService.retrieveCheckoutSession(sessionId);
    if (session.payment_status === 'paid') {
      const intentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id;
      const updated = await finalizePaidSession(sessionId, intentId);
      if (updated) payment = updated;
    }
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

export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  const event = stripeService.constructWebhookEvent(rawBody, signature);

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const intentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id;
      await finalizePaidSession(session.id, intentId);
      break;
    }
    case 'payment_intent.payment_failed': {
      const intent = event.data.object as Stripe.PaymentIntent;
      const payment = await paymentRepo.markPaymentFailedByIntent(intent.id);
      if (payment && ObjectId.isValid(payment.bookingRef)) {
        await appointmentRepo.updateAppointmentPaymentStatus(new ObjectId(payment.bookingRef), 'Failed');
      }
      break;
    }
    case 'checkout.session.expired': {
      const session = event.data.object as Stripe.Checkout.Session;
      const payment = await paymentRepo.markPaymentCancelledBySession(session.id);
      if (payment && ObjectId.isValid(payment.bookingRef)) {
        await appointmentRepo.updateAppointmentPaymentStatus(new ObjectId(payment.bookingRef), 'Cancelled');
      }
      break;
    }
    default:
      break;
  }

  return { received: true, type: event.type };
}
