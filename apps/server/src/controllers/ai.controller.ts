import type { RequestHandler } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import { runSymptomTriage } from '../services/gemini.ts';

const triageBodySchema = z.object({
  message: z.string().trim().min(3, 'Please describe your symptoms (min 3 characters)').max(1500),
});

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

export const aiRateLimiter: RequestHandler = (req, _res, next) => {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((ts) => now - ts < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    hits.set(key, recent);
    return next(new ApiError(429, 'Too many AI triage requests. Please try again in a minute.'));
  }

  recent.push(now);
  hits.set(key, recent);

  if (hits.size > 1000) {
    for (const [ip, timestamps] of hits.entries()) {
      if (timestamps.every((ts) => now - ts >= WINDOW_MS)) hits.delete(ip);
    }
  }

  next();
};

export const aiTriageHandler = asyncHandler(async (req, res) => {
  const { message } = triageBodySchema.parse(req.body);
  const result = await runSymptomTriage(message);
  res.json({ success: true, ...result });
});
