import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import * as reviewRepo from '../repositories/review.repo.ts';
import * as supportRepo from '../repositories/support.repo.ts';
import * as userRepo from '../repositories/user.repo.ts';
import {
  createReviewSchema,
  createSupportSchema,
  updateProfileSchema,
  wishlistDoctorParam,
} from '../validators/misc.validator.ts';

function currentUserId(req: { user?: { id?: string } }): ObjectId {
  try {
    return new ObjectId(req.user?.id ?? '');
  } catch {
    throw new ApiError(401, 'Invalid token subject');
  }
}

export const updateProfileHandler = asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const parsed = updateProfileSchema.parse(req.body);

  const updates: Record<string, unknown> = {};
  if (parsed.name !== undefined) updates.name = parsed.name;
  if (parsed.phone !== undefined) updates.phone = parsed.phone;
  if (parsed.bio !== undefined) updates.bio = parsed.bio;
  if (parsed.avatar !== undefined) updates.avatar = parsed.avatar;

  if (req.user?.role === 'operator') {
    if (parsed.department !== undefined) updates.department = parsed.department;
    if (parsed.specialtyTags !== undefined) updates.specialtyTags = parsed.specialtyTags;
    if (parsed.city !== undefined) updates.city = parsed.city;
    if (parsed.consultationFee !== undefined) updates.consultationFee = parsed.consultationFee;
    if (parsed.clinicAffiliation !== undefined) updates.clinicAffiliation = parsed.clinicAffiliation;
    if (parsed.registrationNumber !== undefined) updates.registrationNumber = parsed.registrationNumber;
    if (parsed.licenseDocUrl !== undefined) updates.licenseDocUrl = parsed.licenseDocUrl;
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No applicable profile fields provided');
  }

  const updated = await userRepo.updateUserProfile(userId, updates);
  if (!updated) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: updated });
});

export const listWishlistHandler = asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const doctors = await userRepo.listWishlistDoctors(userId);
  if (!doctors) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: doctors });
});

export const toggleWishlistHandler = asyncHandler(async (req, res) => {
  const userId = currentUserId(req);
  const { doctorId: rawDoctorId } = wishlistDoctorParam.parse(req.params);
  const doctorId = new ObjectId(rawDoctorId);

  const doctor = await userRepo.findUserById(doctorId);
  if (!doctor || doctor.role !== 'operator') {
    throw new ApiError(404, 'Doctor not found');
  }

  const wishlist = await userRepo.toggleWishlistDoctor(userId, doctorId);
  if (!wishlist) throw new ApiError(404, 'User not found');
  res.json({ success: true, wishlist, data: { wishlist } });
});

export const createReviewHandler = asyncHandler(async (req, res) => {
  const patientId = currentUserId(req);
  const { doctorId: rawDoctorId, rating, comment } = createReviewSchema.parse(req.body);
  const doctorId = new ObjectId(rawDoctorId);

  const doctor = await userRepo.findUserById(doctorId);
  if (!doctor || doctor.role !== 'operator') {
    throw new ApiError(404, 'Doctor not found');
  }

  const completed = await appointmentRepo.listCompletedByPatientAndDoctor(patientId, doctorId);
  if (completed.length === 0) {
    throw new ApiError(403, 'You can only review a doctor after a completed appointment');
  }

  const completedIds = completed
    .map((a) => a._id)
    .filter((id): id is ObjectId => Boolean(id));
  const reviewedIds = await reviewRepo.findReviewedAppointmentIds(completedIds);
  const targetAppointment = completed.find((a) => a._id && !reviewedIds.has(a._id.toHexString()));

  if (!targetAppointment?._id) {
    throw new ApiError(409, 'You have already reviewed all completed visits with this doctor');
  }

  const now = new Date();
  const review = await reviewRepo.insertReview({
    patientId,
    doctorId,
    appointmentId: targetAppointment._id,
    rating,
    comment,
    createdAt: now,
    updatedAt: now,
  });

  const avgRating = await reviewRepo.recalculateDoctorRating(doctorId);
  res.status(201).json({ success: true, data: review, avgRating });
});

export const createSupportTicketHandler = asyncHandler(async (req, res) => {
  const input = createSupportSchema.parse(req.body);
  const ticket = await supportRepo.createSupportTicket(input);
  res.status(201).json({ success: true, ticketId: ticket.ticketId, data: ticket });
});
