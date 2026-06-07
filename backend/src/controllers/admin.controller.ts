import { Request, Response } from 'express';
import { db } from '../db/db.js';
import {
  users, events, tasks, reflectionQuestions,
  taskSubmissions, exchangeQuestions, exchangeAnswers,
  pointsHistory, broadcasts, systemSettings,
} from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import { adjustPointsManually } from '../services/points.service.js';
import { invalidateSettingsCache } from '../services/settings.service.js';
import { assignQuestionToUser } from '../services/exchange.service.js';
import { Parser } from '@json2csv/plainjs';

/**
 * Middleware проверки роли администратора.
 */
export function requireAdmin(req: Request, res: Response, next: any) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// ──────────────────────────────────────────────
// USERS CRUD
// ──────────────────────────────────────────────

export async function getAllUsers(_req: Request, res: Response) {
  const allUsers = await db.query.users.findMany({
    orderBy: [desc(users.points)],
  });
  return res.json(allUsers);
}

// ──────────────────────────────────────────────
// EVENTS CRUD
// ──────────────────────────────────────────────

export async function createEvent(req: Request, res: Response) {
  const { title, description, startTime, endTime, place, track, isKeyBlock } = req.body;
  if (!title || !startTime || !endTime) {
    return res.status(400).json({ error: 'title, startTime, endTime are required' });
  }
  const [event] = await db.insert(events).values({
    title, description, startTime: new Date(startTime), endTime: new Date(endTime),
    place, track, isKeyBlock: isKeyBlock || false,
  }).returning();
  return res.status(201).json(event);
}

export async function updateEvent(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { title, description, startTime, endTime, place, track, isKeyBlock } = req.body;
  const [event] = await db.update(events).set({
    title, description,
    startTime: startTime ? new Date(startTime) : undefined,
    endTime: endTime ? new Date(endTime) : undefined,
    place, track, isKeyBlock,
  }).where(eq(events.id, id)).returning();
  if (!event) return res.status(404).json({ error: 'Event not found' });
  return res.json(event);
}

export async function deleteEvent(req: Request, res: Response) {
  const id = Number(req.params.id);
  await db.delete(events).where(eq(events.id, id));
  return res.json({ success: true });
}

// ──────────────────────────────────────────────
// TASKS CRUD
// ──────────────────────────────────────────────

export async function createTask(req: Request, res: Response) {
  const { title, description, points, deadline, track, allowMultiple, autoApprove } = req.body;
  if (!title || !description) {
    return res.status(400).json({ error: 'title and description are required' });
  }
  const [task] = await db.insert(tasks).values({
    title, description, points: points || 20,
    deadline: deadline ? new Date(deadline) : null,
    track, allowMultiple: allowMultiple || false, autoApprove: autoApprove || false,
  }).returning();
  return res.status(201).json(task);
}

export async function updateTask(req: Request, res: Response) {
  const id = Number(req.params.id);
  const data = req.body;
  if (data.deadline) data.deadline = new Date(data.deadline);
  const [task] = await db.update(tasks).set(data).where(eq(tasks.id, id)).returning();
  if (!task) return res.status(404).json({ error: 'Task not found' });
  return res.json(task);
}

export async function deleteTask(req: Request, res: Response) {
  const id = Number(req.params.id);
  await db.delete(tasks).where(eq(tasks.id, id));
  return res.json({ success: true });
}

// ──────────────────────────────────────────────
// REFLECTION QUESTIONS CRUD
// ──────────────────────────────────────────────

export async function getAllReflectionQuestions(_req: Request, res: Response) {
  const questions = await db.query.reflectionQuestions.findMany({
    orderBy: [desc(reflectionQuestions.publishTime)],
  });
  return res.json(questions);
}

export async function createReflectionQuestion(req: Request, res: Response) {
  const { text, type, track, publishTime, points } = req.body;
  if (!text || !type || !publishTime) {
    return res.status(400).json({ error: 'text, type, publishTime are required' });
  }
  const [question] = await db.insert(reflectionQuestions).values({
    text, type, track: track || 'all',
    publishTime: new Date(publishTime), points: points || 10,
  }).returning();
  return res.status(201).json(question);
}

export async function updateReflectionQuestion(req: Request, res: Response) {
  const id = Number(req.params.id);
  const data = req.body;
  if (data.publishTime) data.publishTime = new Date(data.publishTime);
  const [question] = await db.update(reflectionQuestions)
    .set(data)
    .where(eq(reflectionQuestions.id, id))
    .returning();
  if (!question) return res.status(404).json({ error: 'Question not found' });
  return res.json(question);
}

export async function deleteReflectionQuestion(req: Request, res: Response) {
  const id = Number(req.params.id);
  await db.delete(reflectionQuestions).where(eq(reflectionQuestions.id, id));
  return res.json({ success: true });
}

export async function getAllTasks(_req: Request, res: Response) {
  const allTasks = await db.query.tasks.findMany({
    orderBy: [desc(tasks.createdAt)],
  });
  return res.json(allTasks);
}

// ──────────────────────────────────────────────
// TASK SUBMISSIONS REVIEW
// ──────────────────────────────────────────────

export async function getPendingSubmissions(_req: Request, res: Response) {
  const submissions = await db.query.taskSubmissions.findMany({
    where: eq(taskSubmissions.status, 'pending'),
    with: {
      task: { columns: { title: true, points: true } },
      user: { columns: { firstName: true, lastName: true, track: true } },
    },
    orderBy: [desc(taskSubmissions.createdAt)],
  });
  return res.json(submissions);
}

export async function reviewSubmission(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { status, adminComment } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }

  const [submission] = await db.update(taskSubmissions)
    .set({ status, adminComment: adminComment || null, updatedAt: new Date() })
    .where(eq(taskSubmissions.id, id))
    .returning();

  // Если одобрено — начисляем баллы
  if (status === 'approved') {
    const task = await db.query.tasks.findFirst({
      where: eq(tasks.id, submission.taskId),
    });
    if (task) {
      const { awardPoints } = await import('../services/points.service.js');
      await awardPoints({
        userId: submission.userId,
        points: task.points,
        source: 'task',
        sourceId: submission.id,
      });
    }
  }

  // Отправляем уведомление пользователю о результате проверки
  try {
    const { notifyTaskReviewed } = await import('../services/notifications.service.js');
    await notifyTaskReviewed(id, status as 'approved' | 'rejected', adminComment);
  } catch (err) {
    console.error('❌ Failed to send task review notification:', err);
  }

  return res.json(submission);
}

// ──────────────────────────────────────────────
// EXCHANGE MODERATION
// ──────────────────────────────────────────────

export async function getPendingExchangeQuestions(_req: Request, res: Response) {
  const questions = await db.query.exchangeQuestions.findMany({
    where: eq(exchangeQuestions.status, 'pending'),
    with: {
      user: { columns: { firstName: true, lastName: true, track: true } },
    },
  });
  return res.json(questions);
}

export async function moderateExchangeQuestion(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }
  const [question] = await db.update(exchangeQuestions)
    .set({ status })
    .where(eq(exchangeQuestions.id, id))
    .returning();

  if (status === 'approved' && question) {
    await assignQuestionToUser(question.id);
  }

  return res.json(question);
}

// ──────────────────────────────────────────────
// POINTS MANUAL ADJUSTMENT
// ──────────────────────────────────────────────

export async function manualAdjustPoints(req: Request, res: Response) {
  try {
    const { userId, points, comment } = req.body;
    if (!userId || !points || !comment) {
      return res.status(400).json({ error: 'userId, points, comment are required' });
    }
    const result = await adjustPointsManually({
      userId,
      points,
      comment,
      adminUserId: req.user!.id,
    });
    return res.json(result);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}

// ──────────────────────────────────────────────
// BROADCASTS
// ──────────────────────────────────────────────

export async function createBroadcast(req: Request, res: Response) {
  const { text, image, targetType, targetTracks, targetUserId, scheduledAt } = req.body;
  if (!text || !targetType) {
    return res.status(400).json({ error: 'text and targetType are required' });
  }
  if (!['all', 'track', 'user'].includes(targetType)) {
    return res.status(400).json({ error: 'targetType must be all, track, or user' });
  }
  const [broadcast] = await db.insert(broadcasts).values({
    text,
    image: image || null,
    targetType,
    targetTracks: targetTracks || null,
    targetUserId: targetUserId || null,
    scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
  }).returning();
  return res.status(201).json(broadcast);
}

export async function getAllBroadcasts(_req: Request, res: Response) {
  const allBroadcasts = await db.query.broadcasts.findMany({
    orderBy: [desc(broadcasts.createdAt)],
  });
  return res.json(allBroadcasts);
}

// ──────────────────────────────────────────────
// SYSTEM SETTINGS
// ──────────────────────────────────────────────

export async function getSystemSettings(_req: Request, res: Response) {
  const settings = await db.query.systemSettings.findMany();
  const result: Record<string, unknown> = {};
  for (const s of settings) {
    result[s.key] = s.value;
  }
  return res.json(result);
}

export async function updateSystemSettings(req: Request, res: Response) {
  const { settings } = req.body;
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'settings object is required' });
  }
  for (const [key, value] of Object.entries(settings)) {
    const existing = await db.query.systemSettings.findFirst({
      where: eq(systemSettings.key, key),
    });
    if (existing) {
      await db.update(systemSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(systemSettings.key, key));
    } else {
      await db.insert(systemSettings).values({ key, value });
    }
  }
  invalidateSettingsCache();
  return res.json({ success: true });
}

// ──────────────────────────────────────────────
// EXPORT (CSV)
// ──────────────────────────────────────────────

export async function exportCsv(req: Request, res: Response) {
  const entity = req.params.entity;

  let data: any[] = [];
  let fields: string[] = [];

  switch (entity) {
    case 'users': {
      data = await db.query.users.findMany();
      fields = ['id', 'firstName', 'lastName', 'role', 'track', 'points', 'reflectionLevel', 'reflectionPoints', 'createdAt'];
      break;
    }
    case 'events': {
      data = await db.query.events.findMany({ orderBy: [events.startTime] });
      fields = ['id', 'title', 'startTime', 'endTime', 'place', 'track', 'isKeyBlock'];
      break;
    }
    case 'reflections': {
      data = await db.query.reflectionAnswers.findMany({
        with: { user: { columns: { firstName: true, lastName: true, track: true } }, question: { columns: { text: true, type: true } } },
      });
      fields = ['id', 'user.firstName', 'user.lastName', 'user.track', 'question.text', 'question.type', 'answerText', 'createdAt'];
      break;
    }
    case 'tasks': {
      data = await db.query.taskSubmissions.findMany({
        with: { task: { columns: { title: true } }, user: { columns: { firstName: true, lastName: true, track: true } } },
      });
      fields = ['id', 'task.title', 'user.firstName', 'user.lastName', 'user.track', 'status', 'adminComment', 'createdAt'];
      break;
    }
    case 'exchange': {
      data = await db.query.exchangeQuestions.findMany({
        with: { user: { columns: { firstName: true, lastName: true, track: true } } },
      });
      fields = ['id', 'text', 'scope', 'status', 'user.firstName', 'user.lastName', 'user.track', 'createdAt'];
      break;
    }
    case 'rating': {
      data = await db.query.users.findMany({ orderBy: [desc(users.points)] });
      fields = ['id', 'firstName', 'lastName', 'track', 'points', 'reflectionPoints'];
      break;
    }
    case 'checkins': {
      data = await db.query.stateCheckins.findMany({
        with: { user: { columns: { firstName: true, lastName: true, track: true } } },
      });
      fields = ['id', 'user.firstName', 'user.lastName', 'user.track', 'emotion', 'energyLevel', 'comment', 'createdAt'];
      break;
    }
    default: {
      return res.status(400).json({ error: `Unknown entity: ${entity}. Available: users, events, reflections, tasks, exchange, rating, checkins` });
    }
  }

  try {
    const parser = new Parser({ fields });
    const csv = parser.parse(data);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${entity}-export-${Date.now()}.csv"`);
    return res.send(csv);
  } catch (err) {
    console.error('CSV export error:', err);
    return res.status(500).json({ error: 'CSV generation failed' });
  }
}