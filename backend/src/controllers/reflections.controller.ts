import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { reflectionQuestions, reflectionAnswers } from '../db/schema.js';
import { eq, and, lte, or, sql } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';

// GET /api/reflections — вопросы, доступные пользователю
export async function getReflections(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const now = new Date();

    // Фильтр по треку + времени публикации
    const questions = await db.query.reflectionQuestions.findMany({
      where: and(
        lte(reflectionQuestions.publishTime, now),
        or(
          eq(reflectionQuestions.track, user.track || ''),
          eq(reflectionQuestions.track, 'all'),
          sql`${reflectionQuestions.track} IS NULL`,
        ),
      ),
      orderBy: (q, { asc }) => [asc(q.publishTime)],
    });

    // Определяем, на какие уже отвечали
    const answeredIds = await db.query.reflectionAnswers.findMany({
      where: eq(reflectionAnswers.userId, user.id),
      columns: { questionId: true },
    });
    const answeredSet = new Set(answeredIds.map((a) => a.questionId));

    const result = questions.map((q) => ({
      ...q,
      isAnswered: answeredSet.has(q.id),
      status: answeredSet.has(q.id) ? 'answered' as const : 'pending' as const,
    }));

    return res.json(result);
  } catch (error) {
    console.error('Error fetching reflections:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/reflections/:id/answer — ответить на вопрос
export async function answerReflection(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const questionId = Number(req.params.id);
    if (isNaN(questionId)) {
      return res.status(400).json({ error: 'Invalid question ID' });
    }

    const { answerText } = req.body;
    if (!answerText || typeof answerText !== 'string' || answerText.trim().length === 0) {
      return res.status(400).json({ error: 'Answer text is required' });
    }

    // Проверяем, существует ли вопрос
    const question = await db.query.reflectionQuestions.findFirst({
      where: eq(reflectionQuestions.id, questionId),
    });
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    // Проверяем, не отвечали ли уже
    const existing = await db.query.reflectionAnswers.findFirst({
      where: and(
        eq(reflectionAnswers.userId, user.id),
        eq(reflectionAnswers.questionId, questionId),
      ),
    });
    if (existing) {
      return res.status(409).json({ error: 'Already answered this question' });
    }

    // Сохраняем ответ
    const [answer] = await db.insert(reflectionAnswers).values({
      userId: user.id,
      questionId,
      answerText: answerText.trim(),
    }).returning();

    // Начисляем баллы (рефлексия → reflectionPoints)
    const pointsResult = await awardPoints({
      userId: user.id,
      points: question.points,
      source: 'reflection_question',
      sourceId: answer.id,
      isReflectionPoints: true,
    });

    return res.status(201).json({
      answer,
      pointsAwarded: question.points,
      levelUp: pointsResult.levelUp,
      newLevel: pointsResult.levelUp ? (pointsResult as any).newLevel : undefined,
    });
  } catch (error) {
    console.error('Error answering reflection:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}