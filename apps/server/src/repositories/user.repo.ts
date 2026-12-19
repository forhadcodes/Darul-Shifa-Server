import type { Role } from '@darul-shifa/shared';
import { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { UserDoc } from '../types/index.ts';
import type { DoctorListItem } from './doctor.repo.ts';

const WISHLIST_DOCTOR_PROJECTION = {
  _id: 1,
  name: 1,
  bio: 1,
  image: 1,
  avatar: 1,
  department: 1,
  specialtyTags: 1,
  city: 1,
  consultationFee: 1,
  clinicAffiliation: 1,
  registrationNumber: 1,
  rating: 1,
  isVerified: 1,
} as const;

/** Safe admin-facing projection: never includes auth/session internals or wishlist. */
const ADMIN_USER_PROJECTION = {
  name: 1,
  email: 1,
  phone: 1,
  role: 1,
  image: 1,
  avatar: 1,
  isVerified: 1,
  isSuspended: 1,
  department: 1,
  city: 1,
  consultationFee: 1,
  clinicAffiliation: 1,
  registrationNumber: 1,
  createdAt: 1,
  updatedAt: 1,
} as const;

export async function findUserById(id: ObjectId): Promise<UserDoc | null> {
  return collections.users().findOne({ _id: id });
}

export async function listUsersForAdmin(): Promise<UserDoc[]> {
  return collections
    .users()
    .find({}, { projection: ADMIN_USER_PROJECTION })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function listDoctorsForAdmin(status: 'all' | 'pending' | 'verified' = 'all'): Promise<UserDoc[]> {
  const filter: Record<string, unknown> = { role: 'operator' };
  if (status === 'pending') filter.isVerified = false;
  if (status === 'verified') filter.isVerified = true;

  return collections
    .users()
    .find(filter)
    .sort({ isVerified: 1, createdAt: -1 })
    .toArray();
}

export async function updateDoctorVerification(id: ObjectId, isVerified: boolean): Promise<UserDoc | null> {
  return collections.users().findOneAndUpdate(
    { _id: id, role: 'operator' },
    { $set: { isVerified, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function updateUserAdminStatus(
  id: ObjectId,
  changes: { isSuspended?: boolean; role?: Role },
): Promise<UserDoc | null> {
  return collections.users().findOneAndUpdate(
    { _id: id },
    { $set: { ...changes, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function updateUserProfile(id: ObjectId, changes: Partial<UserDoc>): Promise<UserDoc | null> {
  const next: Partial<UserDoc> = { ...changes, updatedAt: new Date() };
  if (changes.avatar) next.image = changes.avatar;

  return collections.users().findOneAndUpdate(
    { _id: id },
    { $set: next },
    { returnDocument: 'after' },
  );
}

export async function toggleWishlistDoctor(
  userId: ObjectId,
  doctorId: ObjectId,
): Promise<string[] | null> {
  const user = await findUserById(userId);
  if (!user) return null;

  const exists = (user.wishlist ?? []).some((id) => id.equals(doctorId));
  const update = exists
    ? { $pull: { wishlist: doctorId }, $set: { updatedAt: new Date() } }
    : { $addToSet: { wishlist: doctorId }, $set: { updatedAt: new Date() } };

  const updated = await collections.users().findOneAndUpdate(
    { _id: userId },
    update,
    { returnDocument: 'after' },
  );

  return (updated?.wishlist ?? []).map((id) => id.toHexString());
}

/** Populated wishlist for a patient, in the order doctors were saved. */
export async function listWishlistDoctors(userId: ObjectId): Promise<DoctorListItem[] | null> {
  const user = await findUserById(userId);
  if (!user) return null;

  const ids = user.wishlist ?? [];
  if (ids.length === 0) return [];

  const doctors = await collections
    .users()
    .find({ _id: { $in: ids }, role: 'operator' }, { projection: WISHLIST_DOCTOR_PROJECTION })
    .toArray();

  const byId = new Map(doctors.map((doctor) => [doctor._id?.toHexString() ?? '', doctor]));
  const result: DoctorListItem[] = [];
  for (const id of ids) {
    const doctor = byId.get(id.toHexString());
    if (doctor) result.push(doctor as unknown as DoctorListItem);
  }
  return result;
}
