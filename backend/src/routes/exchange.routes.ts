import { Router } from 'express';
import {
  getExchangeQuestions,
  createExchangeQuestion,
  getExchangeQuestionDetail,
  answerExchangeQuestion,
  getIncomingExchange,
  skipIncomingExchange,
  reactToAnswer,
} from '../controllers/exchange.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/incoming', getIncomingExchange);
router.post('/incoming/:assignmentId/skip', skipIncomingExchange);
router.get('/questions', getExchangeQuestions);
router.post('/questions', createExchangeQuestion);
router.get('/questions/:id', getExchangeQuestionDetail);
router.post('/questions/:id/answer', answerExchangeQuestion);
router.post('/answers/:id/react', reactToAnswer);

export default router;