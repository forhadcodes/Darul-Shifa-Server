import { Router } from 'express';
import {
  getAdminAnalyticsHandler,
  getOperatorAnalyticsHandler,
} from '../controllers/analytics.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const analyticsRouter = Router();

analyticsRouter.use('/api/analytics', verifyToken);
analyticsRouter.get('/api/analytics/operator', requireRole('operator'), getOperatorAnalyticsHandler);
analyticsRouter.get('/api/analytics/admin', requireRole('admin'), getAdminAnalyticsHandler);
