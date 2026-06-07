import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { nfoDayReflections, reflectionQuestions } from '../db/schema.js';
import { eq, and, desc, lte } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';

// GET /api/nfo-day/questions — текущий вопрос дня (доступен после publishTime)
export async function getNfoDayQuestion(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    // Ищем вопрос дня от reflection_questions с типом 'day'
    const question = await db.query.reflectionQuestions.findFirst({
      where: and(
        eq(reflectionQuestions.type, 'day'),
        lte(reflectionQuestions.publishTime, now),
      ),
      orderBy: (q, { desc }) => [desc(q.publishTime)],
    });

    if (!question) {
      return res.json({ available: false, message: 'No question available yet' });
    }

    // Проверяем, отвечал ли уже сегодня
    const todayAnswer = await db.query.nfoDayReflections.findFirst({
      where: and(
        eq(nfoDayReflections.userId, user.id),
        eq(nfoDayReflections.date, todayStr),
      ),
    });

    return res.json({
      available: true,
      question: {
        id: question.id,
        text: question.text,
        type: question.type,
        points: question.points,
      },
      isAnswered: !!todayAnswer,
      answer: todayAnswer || undefined,
    });
  } catch (error) {
    console.error('Error fetching NFO day question:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/nfo-day/answer — ответить на вопрос дня
export async function answerNfoDay(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const { answerText, factors } = req.body;

    if (!answerText || typeof answerText !== 'string' || answerText.trim().length === 0) {
      return res.status(400).json({ error: 'Answer text is required' });
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    // Проверяем, не отвечал ли уже сегодня
    const existing = await db.query.nfoDayReflections.findFirst({
      where: and(
        eq(nfoDayReflections.userId, user.id),
        eq(nfoDayReflections.date, todayStr),
      ),
    });

    if (existing) {
      return res.status(409).json({ error: 'Already answered today\'s question' });
    }

    // Валидация факторов (до 3 из 15)
    const validFactors = [
      'Работа в направлении', 'Общие образовательные блоки', 'Выступления спикеров',
      'Практические занятия', 'Работа в группе', 'Общение с участниками',
      'Общение с модераторами', 'Личные размышления', 'Вопросы и рефлексия',
      'Атмосфера программы', 'Внеформальное общение', 'Истории других участников',
      'Задания программы', 'Культурная программа', 'Другое',
    ];

    const selectedFactors: string[] = [];
    if (factors && Array.isArray(factors)) {
      for (const f of factors) {
        if (validFactors.includes(f) && selectedFactors.length < 3) {
          selectedFactors.push(f);
        }
      }
    }
    if (selectedFactors.length === 0) {
      return res.status(400).json({ error: 'Select at least 1 factor (max 3)' });
    }

    const [reflection] = await db.insert(nfoDayReflections).values({
      userId: user.id,
      date: todayStr,
      answerText: answerText.trim(),
      factors: selectedFactors,
    }).returning();

    // Начисляем баллы (рефлексия)
    const pointsResult = await awardPoints({
      userId: user.id,
      points: 15, // настраиваемое значение
      source: 'reflection_question',
      sourceId: reflection.id,
      isReflectionPoints: true,
    });

    return res.status(201).json({
      reflection,
      pointsAwarded: 15,
      levelUp: pointsResult.levelUp,
    });
  } catch (error) {
    console.error('Error answering NFO day:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/nfo-day/history — история моих ответов на вопрос дня
export async function getNfoDayHistory(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const history = await db.query.nfoDayReflections.findMany({
      where: eq(nfoDayReflections.userId, user.id),
      orderBy: [desc(nfoDayReflections.date)],
    });

    return res.json(history);
  } catch (error) {
    console.error('Error fetching NFO day history:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

