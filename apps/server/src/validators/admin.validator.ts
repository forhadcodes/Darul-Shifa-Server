import { objectId, role } from '@darul-shifa/shared';
import { z } from 'zod';

export const adminIdParam = z.object({ id: objectId });

export const adminDoctorsQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'verified']).default('all'),
});

export const verifyDoctorSchema = z.object({
  isVerified: z.boolean(),
});

export const updateUserStatusSchema = z
  .object({
    isSuspended: z.boolean().optional(),
    role: role.optional(),
  })
  .refine((data) => data.isSuspended !== undefined || data.role !== undefined, {
    message: 'Provide at least isSuspended or role',
  });

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(60).optional(),
  isActive: z.boolean().default(true),
});

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(300).optional(),
    icon: z.string().trim().max(60).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one department field is required',
  });
