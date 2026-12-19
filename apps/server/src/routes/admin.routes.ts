import { Router } from 'express';
import {
  createDepartmentHandler,
  deleteDepartmentHandler,
  listAdminBookingsHandler,
  listAdminDepartmentsHandler,
  listAdminDoctorsHandler,
  listAdminTransactionsHandler,
  listAdminUsersHandler,
  updateDepartmentHandler,
  updateUserStatusHandler,
  verifyDoctorHandler,
} from '../controllers/admin.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const adminRouter = Router();

adminRouter.use('/api/admin', verifyToken, requireRole('admin'));
adminRouter.get('/api/admin/doctors', listAdminDoctorsHandler);
adminRouter.patch('/api/admin/doctors/:id/verify', verifyDoctorHandler);
adminRouter.get('/api/admin/users', listAdminUsersHandler);
adminRouter.patch('/api/admin/users/:id/status', updateUserStatusHandler);
adminRouter.get('/api/admin/bookings', listAdminBookingsHandler);
adminRouter.get('/api/admin/transactions', listAdminTransactionsHandler);
adminRouter.get('/api/admin/departments', listAdminDepartmentsHandler);
adminRouter.post('/api/admin/departments', createDepartmentHandler);
adminRouter.patch('/api/admin/departments/:id', updateDepartmentHandler);
adminRouter.delete('/api/admin/departments/:id', deleteDepartmentHandler);
