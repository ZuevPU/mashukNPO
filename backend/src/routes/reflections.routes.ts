import { Router } from 'express';
import { getReflections, answerReflection } from '../controllers/reflections.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getReflections);
router.post('/:id/answer', answerReflection);

export default router;