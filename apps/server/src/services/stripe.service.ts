import Stripe from 'stripe';
import { env } from '../config/env.ts';
import { ApiError } from '../middleware/error.ts';

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(500, 'Stripe secret key is not configured');
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

type StripeErrorLike = {
  code?: unknown;
  type?: unknown;
  rawType?: unknown;
};

function isStripeError(err: unknown): err is StripeErrorLike {
  return (
    typeof err === 'object' &&
    err !== null &&
    ('type' in err || 'rawType' in err || 'code' in err)
  );
}

function toStripeApiError(err: unknown, missingMessage: string): ApiError {
  if (err instanceof ApiError) return err;
  if (isStripeError(err) && err.code === 'resource_missing') {
    return new ApiError(404, missingMessage);
  }
  return new ApiError(502, 'Stripe request failed. Please try again.');
}

export interface CreateCheckoutInput {
  tranId: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  patientEmail?: string;
  doctorName: string;
  department?: string;
  date: string;
  timeSlot: string;
  amountBdt: number;
}

export async function createCheckoutSession(input: CreateCheckoutInput) {
  const stripe = getStripe();
  const unitAmount = Math.round(input.amountBdt * 100); // BDT -> minor units (poisha)
  if (unitAmount <= 0) {
    throw new ApiError(400, 'Consultation fee must be greater than zero');
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: input.patientEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'bdt',
            unit_amount: unitAmount,
            product_data: {
              name: `Consultation — ${input.doctorName}`,
              description: `${input.department ?? 'Specialist'} • ${input.date} (${input.timeSlot})`,
            },
          },
        },
      ],
      metadata: {
        tranId: input.tranId,
        appointmentId: input.appointmentId,
        patientId: input.patientId,
        doctorId: input.doctorId,
      },
      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel?tranId=${encodeURIComponent(input.tranId)}`,
    });

    if (!session.url) {
      throw new ApiError(502, 'Stripe did not return a checkout URL');
    }

    return { checkoutUrl: session.url, sessionId: session.id };
  } catch (err) {
    throw toStripeApiError(err, 'Checkout session not found');
  }
}

export async function retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  try {
    return await getStripe().checkout.sessions.retrieve(sessionId);
  } catch (err) {
    throw toStripeApiError(err, 'Checkout session not found');
  }
}

export async function expireCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  try {
    return await getStripe().checkout.sessions.expire(sessionId);
  } catch (err) {
    throw toStripeApiError(err, 'Checkout session not found');
  }
}
