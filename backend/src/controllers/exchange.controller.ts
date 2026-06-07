import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { exchangeQuestions, exchangeAnswers, exchangeReactions } from '../db/schema.js';
import { eq, and, or, desc, SQL } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';
import { getExchangeAnswerPoints } from '../services/settings.service.js';
import {
  getIncomingQuestionForUser,
  skipIncomingAssignment,
  markAssignmentAnswered,
} from '../services/exchange.service.js';

// GET /api/exchange/questions — лента вопросов
export async function getExchangeQuestions(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const filter = req.query.filter as string || 'all'; // 'all' | 'track'
    const showAll = filter === 'all';

    // Только одобренные вопросы
    const conditions: SQL[] = [eq(exchangeQuestions.status, 'approved')];

    if (!showAll && user.track) {
      const scopeFilter = or(
        eq(exchangeQuestions.scope, 'all'),
        eq(exchangeQuestions.scope, user.track),
      );
      if (scopeFilter) {
        conditions.push(scopeFilter);
      }
    }

    const questions = await db.query.exchangeQuestions.findMany({
      where: and(...conditions),
      orderBy: (q, { desc }) => [desc(q.createdAt)],
      with: {
        user: {
          columns: {
            id: true,
            firstName: true,
            lastName: true,
            track: true,
          },
        },
        answers: {
          columns: {
            id: true,
          },
        },
      },
    });

    const result = questions.map((q) => ({
      id: q.id,
      text: q.text,
      scope: q.scope,
      createdAt: q.createdAt,
      author: q.user,
      answerCount: q.answers.length,
    }));

    return res.json(result);
  } catch (error) {
    console.error('Error fetching exchange questions:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/exchange/questions — задать вопрос
export async function createExchangeQuestion(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const { text, scope } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Question text is required' });
    }

    const validScopes = ['all', 'track'];
    const questionScope = validScopes.includes(scope) ? scope : 'all';

    const [question] = await db.insert(exchangeQuestions).values({
      userId: user.id,
      text: text.trim(),
      scope: questionScope,
      status: 'pending', // на модерацию
    }).returning();

    return res.status(201).json({
      ...question,
      message: 'Question sent for moderation',
    });
  } catch (error) {
    console.error('Error creating exchange question:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/exchange/questions/:id — просмотр вопроса с ответами
export async function getExchangeQuestionDetail(req: Request, res: Response) {
  try {
    const questionId = Number(req.params.id);
    if (isNaN(questionId)) {
      return res.status(400).json({ error: 'Invalid question ID' });
    }

    const question = await db.query.exchangeQuestions.findFirst({
      where: eq(exchangeQuestions.id, questionId),
      with: {
        user: {
          columns: { id: true, firstName: true, lastName: true, track: true },
        },
        answers: {
          with: {
            user: {
              columns: { id: true, firstName: true, lastName: true, track: true },
            },
            reactions: {
              columns: { id: true, userId: true, reactionType: true },
            },
          },
          orderBy: (a, { asc }) => [asc(a.createdAt)],
        },
      },
    });

    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    return res.json(question);
  } catch (error) {
    console.error('Error fetching question detail:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/exchange/questions/:id/answer — ответить на вопрос
export async function answerExchangeQuestion(req: Request, res: Response) {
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

    // Проверяем, существует ли вопрос и одобрен ли
    const question = await db.query.exchangeQuestions.findFirst({
      where: and(
        eq(exchangeQuestions.id, questionId),
        eq(exchangeQuestions.status, 'approved'),
      ),
    });
    if (!question) {
      return res.status(404).json({ error: 'Question not found or not yet approved' });
    }

    // Сохраняем ответ
    const [answer] = await db.insert(exchangeAnswers).values({
      questionId,
      userId: user.id,
      answerText: answerText.trim(),
    }).returning();

    const exchangePoints = await getExchangeAnswerPoints();
    await awardPoints({
      userId: user.id,
      points: exchangePoints,
      source: 'exchange_answer',
      sourceId: answer.id,
    });

    await markAssignmentAnswered(questionId, user.id);

    return res.status(201).json({
      answer,
      pointsAwarded: exchangePoints,
    });
  } catch (error) {
    console.error('Error answering exchange question:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/exchange/incoming — входящий вопрос для текущего пользователя
export async function getIncomingExchange(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const incoming = await getIncomingQuestionForUser(user.id);
    return res.json(incoming);
  } catch (error) {
    console.error('Error fetching incoming exchange:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/exchange/incoming/:assignmentId/skip — пропустить входящий вопрос
export async function skipIncomingExchange(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const assignmentId = Number(req.params.assignmentId);
    if (isNaN(assignmentId)) {
      return res.status(400).json({ error: 'Invalid assignment ID' });
    }

    const reassigned = await skipIncomingAssignment(assignmentId, user.id);
    return res.json({ skipped: true, reassigned: !!reassigned });
  } catch (error) {
    console.error('Error skipping incoming exchange:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/exchange/answers/:id/react — поставить реакцию
export async function reactToAnswer(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const answerId = Number(req.params.id);
    if (isNaN(answerId)) {
      return res.status(400).json({ error: 'Invalid answer ID' });
    }

    const { reactionType } = req.body;
    const type = reactionType || 'like';

    // Проверяем, не ставил ли уже реакцию
    const existing = await db.query.exchangeReactions.findFirst({
      where: and(
        eq(exchangeReactions.answerId, answerId),
        eq(exchangeReactions.userId, user.id),
      ),
    });

    if (existing) {
      // Убираем реакцию (toggle)
      await db.delete(exchangeReactions)
        .where(eq(exchangeReactions.id, existing.id));
      return res.json({ reacted: false, message: 'Reaction removed' });
    }

    const [reaction] = await db.insert(exchangeReactions).values({
      answerId,
      userId: user.id,
      reactionType: type,
    }).returning();

    return res.status(201).json({ reacted: true, reaction });
  } catch (error) {
    console.error('Error reacting to answer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}