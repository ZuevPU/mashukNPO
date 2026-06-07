import { Router } from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/users.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Все роуты требуют авторизации
router.use(authMiddleware);

router.get('/me', getMyProfile);
router.patch('/me', updateMyProfile);

export default router;