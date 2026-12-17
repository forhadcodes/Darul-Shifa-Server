import { Router } from 'express';
import {
  createReviewHandler,
  createSupportTicketHandler,
  toggleWishlistHandler,
  updateProfileHandler,
} from '../controllers/misc.controller.ts';
import { requireRole, verifyToken } from '../middleware/auth.ts';

export const miscRouter = Router();

miscRouter.post('/api/support', createSupportTicketHandler);
miscRouter.patch('/api/users/profile', verifyToken, updateProfileHandler);
miscRouter.patch('/api/wishlist/:doctorId', verifyToken, requireRole('user'), toggleWishlistHandler);
miscRouter.post('/api/reviews', verifyToken, requireRole('user'), createReviewHandler);
