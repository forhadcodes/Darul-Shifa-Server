import { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';

export interface MonthlyVolumeItem {
  month: string;
  appointments: number;
  revenue: number;
}

export interface OperatorAnalytics {
  totalRevenue: number;
  totalConsultations: number;
  avgRating: number;
  reviewCount: number;
  monthlyVolume: MonthlyVolumeItem[];
}

export interface TopSpecialtyItem {
  department: string;
  count: number;
  revenue: number;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalUsers: number;
  activeAppointments: number;
  topSpecialties: TopSpecialtyItem[];
}

export async function getOperatorAnalytics(doctorId: ObjectId): Promise<OperatorAnalytics> {
  const [summaryRows, monthlyVolume, fallbackReviewRows] = await Promise.all([
    collections
      .appointments()
      .aggregate<{
        totalRevenue: number;
        totalConsultations: number;
        avgRating: number;
        reviewCount: number;
      }>([
        { $match: { doctorId, paymentStatus: 'Paid' } },
        {
          $group: {
            _id: '$doctorId',
            totalRevenue: { $sum: '$fee' },
            totalConsultations: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'reviews',
            localField: '_id',
            foreignField: 'doctorId',
            as: 'reviews',
          },
        },
        {
          $project: {
            _id: 0,
            totalRevenue: 1,
            totalConsultations: 1,
            avgRating: {
              $round: [{ $ifNull: [{ $avg: '$reviews.rating' }, 0] }, 2],
            },
            reviewCount: { $size: '$reviews' },
          },
        },
      ])
      .toArray(),
    collections
      .appointments()
      .aggregate<MonthlyVolumeItem>([
        { $match: { doctorId, status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $substrCP: ['$date', 0, 7] },
            appointments: { $sum: 1 },
            revenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$fee', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, month: '$_id', appointments: 1, revenue: 1 } },
      ])
      .toArray(),
    collections
      .reviews()
      .aggregate<{ avgRating: number; reviewCount: number }>([
        { $match: { doctorId } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            avgRating: { $round: [{ $ifNull: ['$avgRating', 0] }, 2] },
            reviewCount: 1,
          },
        },
      ])
      .toArray(),
  ]);

  const summary = summaryRows[0];
  const fallbackReview = fallbackReviewRows[0];

  return {
    totalRevenue: summary?.totalRevenue ?? 0,
    totalConsultations: summary?.totalConsultations ?? 0,
    avgRating: summary?.avgRating ?? fallbackReview?.avgRating ?? 0,
    reviewCount: summary?.reviewCount ?? fallbackReview?.reviewCount ?? 0,
    monthlyVolume,
  };
}

export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const [revenueRows, totalUsers, activeRows, topSpecialties] = await Promise.all([
    collections
      .appointments()
      .aggregate<{ totalRevenue: number }>([
        { $match: { paymentStatus: 'Paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$fee' } } },
        { $project: { _id: 0, totalRevenue: 1 } },
      ])
      .toArray(),
    collections.users().countDocuments({}),
    collections
      .appointments()
      .aggregate<{ count: number }>([
        { $match: { status: { $in: ['Pending', 'Confirmed', 'In-Progress'] } } },
        { $count: 'count' },
      ])
      .toArray(),
    collections
      .appointments()
      .aggregate<TopSpecialtyItem>([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $lookup: {
            from: 'user',
            localField: 'doctorId',
            foreignField: '_id',
            as: 'doctor',
          },
        },
        { $unwind: '$doctor' },
        {
          $group: {
            _id: { $ifNull: ['$doctor.department', 'General'] },
            count: { $sum: 1 },
            revenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$fee', 0] },
            },
          },
        },
        { $sort: { count: -1, revenue: -1 } },
        { $limit: 6 },
        { $project: { _id: 0, department: '$_id', count: 1, revenue: 1 } },
      ])
      .toArray(),
  ]);

  return {
    totalRevenue: revenueRows[0]?.totalRevenue ?? 0,
    totalUsers,
    activeAppointments: activeRows[0]?.count ?? 0,
    topSpecialties,
  };
}
