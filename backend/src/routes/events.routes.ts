import { Router } from 'express';
import { getEvents, getEventById, getCurrentEventEndpoint } from '../controllers/events.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Все роуты требуют авторизации
router.use(authMiddleware);

router.get('/', getEvents);
router.get('/current', getCurrentEventEndpoint);
router.get('/:id', getEventById);

export default router;