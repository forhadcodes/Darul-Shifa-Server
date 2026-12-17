import { Router } from 'express';
import {
  cancelAppointmentHandler,
  createAppointmentHandler,
  listMyAppointmentsHandler,
  updateAppointmentAttendanceHandler,
  updateAppointmentPrescriptionHandler,
  updateAppointmentStatusHandler,
} from '../controllers/appointments.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const appointmentsRouter = Router();

appointmentsRouter.use('/api/appointments', verifyToken);
appointmentsRouter.post('/api/appointments', requireRole('user'), createAppointmentHandler);
appointmentsRouter.get('/api/appointments/my', listMyAppointmentsHandler);
appointmentsRouter.patch('/api/appointments/:id/cancel', requireRole('user'), cancelAppointmentHandler);
appointmentsRouter.patch('/api/appointments/:id/status', requireRole('operator'), updateAppointmentStatusHandler);
appointmentsRouter.patch('/api/appointments/:id/attendance', requireRole('operator'), updateAppointmentAttendanceHandler);
appointmentsRouter.patch(
  '/api/appointments/:id/prescription',
  requireRole('operator'),
  updateAppointmentPrescriptionHandler,
);
