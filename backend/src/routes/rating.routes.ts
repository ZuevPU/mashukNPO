import { Router } from 'express';
import { getTrackRating, getAllRating, getMyRating } from '../controllers/rating.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/track', getTrackRating);
router.get('/all', getAllRating);
router.get('/me', getMyRating);

export default router;