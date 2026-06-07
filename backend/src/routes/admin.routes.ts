import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  requireAdmin,
  getAllUsers,
  createEvent, updateEvent, deleteEvent,
  createTask, updateTask, deleteTask, getAllTasks,
  getAllReflectionQuestions, createReflectionQuestion,
  updateReflectionQuestion, deleteReflectionQuestion,
  getPendingSubmissions, reviewSubmission,
  getPendingExchangeQuestions, moderateExchangeQuestion,
  manualAdjustPoints,
  createBroadcast, getAllBroadcasts,
  getSystemSettings, updateSystemSettings,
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
router.get('/tasks', getAllTasks);
router.post('/tasks', createTask);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', deleteTask);

// ── Reflections ──
router.get('/reflections', getAllReflectionQuestions);
router.post('/reflections', createReflectionQuestion);
router.patch('/reflections/:id', updateReflectionQuestion);
router.delete('/reflections/:id', deleteReflectionQuestion);

// ── Task submissions review ──
router.get('/submissions/pending', getPendingSubmissions);
router.patch('/submissions/:id/review', reviewSubmission);

// ── Exchange moderation ──
router.get('/exchange/pending', getPendingExchangeQuestions);
router.patch('/exchange/:id/moderate', moderateExchangeQuestion);

// ── Points manual ──
router.post('/points/adjust', manualAdjustPoints);

// ── Broadcasts ──
router.get('/broadcasts', getAllBroadcasts);
router.post('/broadcasts', createBroadcast);

// ── System Settings ──
router.get('/settings', getSystemSettings);
router.patch('/settings', updateSystemSettings);

// ── Export ──
router.get('/export/:entity', exportCsv);

export default router;