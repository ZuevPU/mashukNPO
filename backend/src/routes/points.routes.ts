import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getMyPointsHistory } from '../controllers/points.controller.js';

const router = Router();

router.use(authMiddleware);
router.get('/history', getMyPointsHistory);

export default router;
