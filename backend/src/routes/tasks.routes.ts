import { Router } from 'express';
import { getTasks, submitTask, getMyTaskSubmissions } from '../controllers/tasks.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getTasks);
router.post('/:id/submit', submitTask);
router.get('/:id/submissions', getMyTaskSubmissions);

export default router;