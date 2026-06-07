import { Router } from 'express';
import { getNfoDayQuestion, answerNfoDay, getNfoDayHistory } from '../controllers/nfoDay.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/questions', getNfoDayQuestion);
router.post('/answer', answerNfoDay);
router.get('/history', getNfoDayHistory);

export default router;