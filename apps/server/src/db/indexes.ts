import { collections } from './collections.ts';

/** Create all indexes at startup — never rely on lazy index creation in production. */
export async function createIndexes(): Promise<void> {
  await Promise.all([
    // Challenge 4: compound doctor search index.
    collections.users().createIndex(
      { department: 1, city: 1, consultationFee: 1, rating: 1, isVerified: 1 },
      { name: 'doctor_search' },
    ),
    // Challenge 2: one active booking per slot + doctor/date/time lookups.
    collections.appointments().createIndex(
      { slotId: 1 },
      {
        name: 'uniq_active_slot',
        unique: true,
        partialFilterExpression: { status: { $in: ['Pending', 'Confirmed', 'In-Progress'] } },
      },
    ),
    collections.appointments().createIndex({ patientId: 1, status: 1 }, { name: 'patient_status' }),
    collections.appointments().createIndex({ doctorId: 1, date: 1, status: 1 }, { name: 'doctor_date_status' }),

    // No duplicate active slot for the same doctor/date/time; booked slots may be recreated.
    collections.slots().createIndex(
      { doctorId: 1, date: 1, startTime: 1 },
      {
        name: 'uniq_active_slot_time',
        unique: true,
        partialFilterExpression: { status: { $in: ['available', 'held'] } },
      },
    ),
    collections.slots().createIndex({ doctorId: 1, status: 1, date: 1 }, { name: 'doctor_status_date' }),

    collections.payments().createIndex({ tranId: 1 }, { name: 'uniq_tran', unique: true }),
    collections.payments().createIndex({ bookingRef: 1 }, { name: 'booking_ref' }),
    collections.payments().createIndex({ patientId: 1 }, { name: 'payment_patient' }),

    collections.reviews().createIndex({ appointmentId: 1 }, { name: 'uniq_review_appointment', unique: true }),
    collections.reviews().createIndex({ doctorId: 1, rating: -1 }, { name: 'doctor_rating' }),

    collections.departments().createIndex({ name: 1 }, { name: 'uniq_department', unique: true }),
    collections.clinics().createIndex({ city: 1 }, { name: 'clinic_city' }),
    collections.supportTickets().createIndex({ ticketId: 1 }, { name: 'uniq_ticket', unique: true, sparse: true }),
  ]);
}
