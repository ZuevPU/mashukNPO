import { Router } from 'express';
import { getCheckins, createCheckin } from '../controllers/checkins.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getCheckins);
router.post('/', createCheckin);

export default router;