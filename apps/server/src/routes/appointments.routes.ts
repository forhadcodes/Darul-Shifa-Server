import { Router } from 'express';
import {
  cancelAppointmentHandler,
  createAppointmentHandler,
  listMyAppointmentsHandler,
} from '../controllers/appointments.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const appointmentsRouter = Router();

appointmentsRouter.use(verifyToken);
appointmentsRouter.post('/api/appointments', requireRole('user'), createAppointmentHandler);
appointmentsRouter.get('/api/appointments/my', listMyAppointmentsHandler);
appointmentsRouter.patch('/api/appointments/:id/cancel', requireRole('user'), cancelAppointmentHandler);
