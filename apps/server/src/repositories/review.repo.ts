import { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { ReviewDoc } from '../types/index.ts';

export async function findReviewedAppointmentIds(appointmentIds: ObjectId[]): Promise<Set<string>> {
  if (appointmentIds.length === 0) return new Set();
  const existing = await collections
    .reviews()
    .find({ appointmentId: { $in: appointmentIds } }, { projection: { appointmentId: 1 } })
    .toArray();
  return new Set(existing.map((r) => r.appointmentId.toHexString()));
}

export async function insertReview(review: ReviewDoc): Promise<ReviewDoc> {
  await collections.reviews().insertOne(review);
  return review;
}

export async function recalculateDoctorRating(doctorId: ObjectId): Promise<number> {
  const [agg] = await collections
    .reviews()
    .aggregate<{ avgRating: number }>([
      { $match: { doctorId } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } },
      { $project: { _id: 0, avgRating: { $round: ['$avgRating', 2] } } },
    ])
    .toArray();

  const rating = agg?.avgRating ?? 0;
  await collections.users().updateOne(
    { _id: doctorId },
    { $set: { rating, updatedAt: new Date() } },
  );
  return rating;
}
