import type { ObjectId } from 'mongodb';
import { collections } from '../db/collections.ts';
import type { DepartmentDoc } from '../types/index.ts';

export async function listDepartments(): Promise<DepartmentDoc[]> {
  return collections.departments().find({ isActive: true }).sort({ name: 1 }).toArray();
}

export async function listAllDepartments(): Promise<DepartmentDoc[]> {
  return collections.departments().find({}).sort({ name: 1 }).toArray();
}

export async function createDepartment(input: {
  name: string;
  description?: string;
  icon?: string;
  isActive: boolean;
}): Promise<DepartmentDoc> {
  const now = new Date();
  const doc: DepartmentDoc = {
    name: input.name,
    description: input.description,
    icon: input.icon,
    isActive: input.isActive,
    createdAt: now,
    updatedAt: now,
  };
  await collections.departments().insertOne(doc);
  return doc;
}

export async function updateDepartment(
  id: ObjectId,
  changes: Partial<Pick<DepartmentDoc, 'name' | 'description' | 'icon' | 'isActive'>>,
): Promise<DepartmentDoc | null> {
  return collections.departments().findOneAndUpdate(
    { _id: id },
    { $set: { ...changes, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function deleteDepartment(id: ObjectId): Promise<boolean> {
  const res = await collections.departments().deleteOne({ _id: id });
  return res.deletedCount === 1;
}
