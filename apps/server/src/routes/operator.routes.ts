import { Router } from 'express';
import {
  updateAttendanceHandler,
  updatePrescriptionHandler,
  updateStatusHandler,
} from '../controllers/operator.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';
import { requireVerifiedOperator } from '../middleware/operator.ts';

export const operatorRouter = Router();

const guard = [verifyToken, requireRole('operator'), requireVerifiedOperator];
operatorRouter.patch('/api/appointments/:id/status', ...guard, updateStatusHandler);
operatorRouter.patch('/api/appointments/:id/attendance', ...guard, updateAttendanceHandler);
operatorRouter.patch('/api/appointments/:id/prescription', ...guard, updatePrescriptionHandler);
