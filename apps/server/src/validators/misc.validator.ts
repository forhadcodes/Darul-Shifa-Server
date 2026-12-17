import { email, fee, name, objectId, phone } from '@darul-shifa/shared';
import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: name.optional(),
    phone: phone.optional(),
    bio: z.string().trim().max(1000).optional(),
    avatar: z.string().trim().url().optional(),
    // Operator credential fields
    department: z.string().trim().min(2).max(80).optional(),
    specialtyTags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
    city: z.string().trim().min(2).max(60).optional(),
    consultationFee: fee.optional(),
    clinicAffiliation: z.string().trim().min(2).max(120).optional(),
    registrationNumber: z.string().trim().min(3).max(60).optional(),
    licenseDocUrl: z.string().trim().url().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field is required',
  });

export const wishlistDoctorParam = z.object({
  doctorId: objectId,
});

export const createReviewSchema = z.object({
  doctorId: objectId,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export const createSupportSchema = z.object({
  name,
  email,
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(3000),
});
