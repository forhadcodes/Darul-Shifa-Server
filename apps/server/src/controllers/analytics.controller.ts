import { ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/auth.ts';
import { ApiError } from '../middleware/error.ts';
import { getAdminAnalytics, getOperatorAnalytics } from '../repositories/analytics.repo.ts';

function currentUserId(req: { user?: { id?: string } }): ObjectId {
  try {
    return new ObjectId(req.user?.id ?? '');
  } catch {
    throw new ApiError(401, 'Invalid token subject');
  }
}

export const getOperatorAnalyticsHandler = asyncHandler(async (req, res) => {
  const data = await getOperatorAnalytics(currentUserId(req));
  res.json({ success: true, data });
});

export const getAdminAnalyticsHandler = asyncHandler(async (_req, res) => {
  const data = await getAdminAnalytics();
  res.json({ success: true, data });
});
