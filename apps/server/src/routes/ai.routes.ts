import { Router } from 'express';
import { aiRateLimiter, aiTriageHandler } from '../controllers/ai.controller.ts';

export const aiRouter = Router();

aiRouter.post('/api/ai/triage', aiRateLimiter, aiTriageHandler);
