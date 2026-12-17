import type { Role } from '@darul-shifa/shared';
import { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { UserDoc } from '../types/index.ts';

export async function findUserById(id: ObjectId): Promise<UserDoc | null> {
  return collections.users().findOne({ _id: id });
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
