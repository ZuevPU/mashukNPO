import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  requireAdmin,
  getAllUsers,
  createEvent, updateEvent, deleteEvent,
  createTask, updateTask, deleteTask,
  createReflectionQuestion,
  getPendingSubmissions, reviewSubmission,
  getPendingExchangeQuestions, moderateExchangeQuestion,
  manualAdjustPoints,
  exportCsv,
} from '../controllers/admin.controller.js';

const router = Router();

// Все админ-роуты: auth + admin role check
router.use(authMiddleware);
router.use(requireAdmin);

// ── Users ──
router.get('/users', getAllUsers);

// ── Events CRUD ──
router.post('/events', createEvent);
router.patch('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);

// ── Tasks CRUD ──
router.post('/tasks', createTask);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', deleteTask);

// ── Reflections ──
router.post('/reflections', createReflectionQuestion);

// ── Task submissions review ──
router.get('/submissions/pending', getPendingSubmissions);
router.patch('/submissions/:id/review', reviewSubmission);

// ── Exchange moderation ──
router.get('/exchange/pending', getPendingExchangeQuestions);
router.patch('/exchange/:id/moderate', moderateExchangeQuestion);

// ── Points manual ──
router.post('/points/adjust', manualAdjustPoints);

// ── Export ──
router.get('/export/:entity', exportCsv);

export default router;