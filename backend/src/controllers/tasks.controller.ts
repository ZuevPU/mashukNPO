import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { tasks, taskSubmissions } from '../db/schema.js';
import { eq, and, or, sql, desc } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';

// GET /api/tasks — список заданий для пользователя
export async function getTasks(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const taskList = await db.query.tasks.findMany({
      where: or(
        eq(tasks.track, user.track || ''),
        eq(tasks.track, 'all'),
        sql`${tasks.track} IS NULL`,
      ),
      orderBy: (t, { asc }) => [asc(t.createdAt)],
    });

    // Для каждого задания проверяем статус выполнения
    const result = await Promise.all(taskList.map(async (task) => {
      const submissions = await db.query.taskSubmissions.findMany({
        where: and(
          eq(taskSubmissions.taskId, task.id),
          eq(taskSubmissions.userId, user.id),
        ),
        orderBy: (s, { desc }) => [desc(s.createdAt)],
      });

      const latestSubmission = submissions[0] || null;

      // Статус задания
      let taskStatus: 'pending' | 'approved' | 'rejected' | 'not_started' = 'not_started';
      if (latestSubmission) {
        taskStatus = latestSubmission.status as any;
      }

      return {
        ...task,
        submissionCount: submissions.length,
        lastSubmission: latestSubmission
          ? {
              id: latestSubmission.id,
              status: latestSubmission.status,
              answerText: latestSubmission.answerText,
              photos: latestSubmission.photos,
              adminComment: latestSubmission.adminComment,
              createdAt: latestSubmission.createdAt,
            }
          : null,
        status: taskStatus,
      };
    }));

    return res.json(result);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/tasks/:id/submit — выполнить задание
export async function submitTask(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const taskId = Number(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    const { answerText, photos } = req.body;

    // Проверяем задание
    const task = await db.query.tasks.findFirst({
      where: eq(tasks.id, taskId),
    });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Проверяем флаг повторного выполнения
    if (!task.allowMultiple) {
      const existing = await db.query.taskSubmissions.findFirst({
        where: and(
          eq(taskSubmissions.taskId, taskId),
          eq(taskSubmissions.userId, user.id),
          eq(taskSubmissions.status, 'approved'),
        ),
      });
      if (existing) {
        return res.status(409).json({ error: 'Task already completed and resubmission is not allowed' });
      }
    }

    // Проверяем фото (макс 3)
    const photoArray: string[] = [];
    if (photos && Array.isArray(photos)) {
      if (photos.length > 3) {
        return res.status(400).json({ error: 'Maximum 3 photos allowed' });
      }
      photoArray.push(...photos.filter((p: any) => typeof p === 'string'));
    }

    // Определяем статус (autoApprove или на проверку)
    const status = task.autoApprove ? 'approved' : 'pending';

    // Сохраняем submission
    const [submission] = await db.insert(taskSubmissions).values({
      taskId,
      userId: user.id,
      answerText: answerText || null,
      photos: photoArray.length > 0 ? photoArray : null,
      status,
    }).returning();

    // Если autoApprove — сразу начисляем баллы
    let pointsResult = null;
    if (task.autoApprove) {
      pointsResult = await awardPoints({
        userId: user.id,
        points: task.points,
        source: 'task',
        sourceId: submission.id,
      });
    }

    return res.status(201).json({
      submission,
      isPendingReview: status === 'pending',
      pointsAwarded: pointsResult ? task.points : 0,
    });
  } catch (error) {
    console.error('Error submitting task:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/tasks/:id/submissions — история моих выполнений
export async function getMyTaskSubmissions(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const taskId = Number(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    const submissions = await db.query.taskSubmissions.findMany({
      where: and(
        eq(taskSubmissions.taskId, taskId),
        eq(taskSubmissions.userId, user.id),
      ),
      orderBy: (s, { desc }) => [desc(s.createdAt)],
    });

    return res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}