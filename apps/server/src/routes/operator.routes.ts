import { Router } from 'express';
import {
  updateAttendanceHandler,
  updatePrescriptionHandler,
  updateStatusHandler,
} from '../controllers/operator.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';
import { requireVerifiedOperator } from '../middleware/operator.ts';

export const operatorRouter = Router();

operatorRouter.use(verifyToken, requireRole('operator'), requireVerifiedOperator);
operatorRouter.patch('/api/appointments/:id/status', updateStatusHandler);
operatorRouter.patch('/api/appointments/:id/attendance', updateAttendanceHandler);
operatorRouter.patch('/api/appointments/:id/prescription', updatePrescriptionHandler);
