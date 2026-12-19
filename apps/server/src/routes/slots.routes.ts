import { Router } from 'express';
import { requireRole, verifyToken } from '../middleware/auth.ts';
import { requireVerifiedOperator } from '../middleware/operator.ts';
import {
  createSlotHandler,
  deleteSlotHandler,
  listMySlotsHandler,
  listSlotsByDoctorHandler,
  updateSlotHandler,
} from '../controllers/slots.controller.ts';

export const slotsRouter = Router();

// Public: available slots grouped by date.
slotsRouter.get('/api/slots/doctor/:id', listSlotsByDoctorHandler);

// Operator-only slot management.
const guard = [verifyToken, requireRole('operator'), requireVerifiedOperator];
slotsRouter.get('/api/slots/my', ...guard, listMySlotsHandler);
slotsRouter.post('/api/slots', ...guard, createSlotHandler);
slotsRouter.patch('/api/slots/:id', ...guard, updateSlotHandler);
slotsRouter.delete('/api/slots/:id', ...guard, deleteSlotHandler);
