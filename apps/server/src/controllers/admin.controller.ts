import { MongoServerError, ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import * as appointmentRepo from '../repositories/appointment.repo.ts';
import * as departmentRepo from '../repositories/department.repo.ts';
import * as paymentRepo from '../repositories/payment.repo.ts';
import * as userRepo from '../repositories/user.repo.ts';
import {
  adminDoctorsQuerySchema,
  adminIdParam,
  createDepartmentSchema,
  updateDepartmentSchema,
  updateUserStatusSchema,
  verifyDoctorSchema,
} from '../validators/admin.validator.ts';

function isDuplicateKeyError(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === 11000;
}

export const listAdminDoctorsHandler = asyncHandler(async (req, res) => {
  const { status } = adminDoctorsQuerySchema.parse(req.query);
  const data = await userRepo.listDoctorsForAdmin(status);
  res.json({ success: true, data });
});

export const verifyDoctorHandler = asyncHandler(async (req, res) => {
  const { id } = adminIdParam.parse(req.params);
  const { isVerified } = verifyDoctorSchema.parse(req.body);
  const updated = await userRepo.updateDoctorVerification(new ObjectId(id), isVerified);
  if (!updated) throw new ApiError(404, 'Doctor not found');
  res.json({ success: true, data: updated });
});

export const listAdminUsersHandler = asyncHandler(async (_req, res) => {
  const data = await userRepo.listUsersForAdmin();
  res.json({ success: true, data });
});

export const updateUserStatusHandler = asyncHandler(async (req, res) => {
  const { id } = adminIdParam.parse(req.params);
  const changes = updateUserStatusSchema.parse(req.body);
  const targetId = new ObjectId(id);

  if (req.user?.id === id && (changes.isSuspended === true || (changes.role && changes.role !== 'admin'))) {
    throw new ApiError(400, 'Cannot suspend or demote your own admin account');
  }

  const updated = await userRepo.updateUserAdminStatus(targetId, changes);
  if (!updated) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: updated });
});

export const listAdminBookingsHandler = asyncHandler(async (_req, res) => {
  const data = await appointmentRepo.listAllBookingsForAdmin();
  res.json({ success: true, data });
});

export const listAdminTransactionsHandler = asyncHandler(async (_req, res) => {
  const data = await paymentRepo.listAllTransactionsForAdmin();
  res.json({ success: true, data });
});

export const listAdminDepartmentsHandler = asyncHandler(async (_req, res) => {
  const data = await departmentRepo.listAllDepartments();
  res.json({ success: true, data });
});

export const createDepartmentHandler = asyncHandler(async (req, res) => {
  const input = createDepartmentSchema.parse(req.body);
  try {
    const data = await departmentRepo.createDepartment(input);
    res.status(201).json({ success: true, data });
  } catch (err) {
    if (isDuplicateKeyError(err)) throw new ApiError(409, 'Department already exists');
    throw err;
  }
});

export const updateDepartmentHandler = asyncHandler(async (req, res) => {
  const { id } = adminIdParam.parse(req.params);
  const changes = updateDepartmentSchema.parse(req.body);
  try {
    const data = await departmentRepo.updateDepartment(new ObjectId(id), changes);
    if (!data) throw new ApiError(404, 'Department not found');
    res.json({ success: true, data });
  } catch (err) {
    if (isDuplicateKeyError(err)) throw new ApiError(409, 'Department name already exists');
    throw err;
  }
});

export const deleteDepartmentHandler = asyncHandler(async (req, res) => {
  const { id } = adminIdParam.parse(req.params);
  const deleted = await departmentRepo.deleteDepartment(new ObjectId(id));
  if (!deleted) throw new ApiError(404, 'Department not found');
  res.json({ success: true, message: 'Department deleted' });
});
