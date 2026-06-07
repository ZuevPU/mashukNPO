import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { trainerSelfDiagnostics } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';

// 9 блоков самодиагностики с вопросами
const DIAGNOSTIC_BLOCKS = [
  {
    blockId: 1,
    title: 'Методическое мастерство',
    questions: [
      { id: 1, text: 'Насколько уверенно ты разрабатываешь структуру образовательной программы?' },
      { id: 2, text: 'Как ты оцениваешь свои навыки подбора методов обучения?' },
    ],
  },
  {
    blockId: 2,
    title: 'Работа с содержанием',
    questions: [
      { id: 1, text: 'Насколько хорошо ты адаптируешь материал под аудиторию?' },
    ],
  },
  {
    blockId: 3,
    title: 'Конструирование и проведение игр и упражнений',
    questions: [
      { id: 1, text: 'Как ты оцениваешь свои навыки разработки игр?' },
    ],
  },
  {
    blockId: 4,
    title: 'Работа с группой',
    questions: [
      { id: 1, text: 'Насколько эффективно ты управляешь групповой динамикой?' },
    ],
  },
  {
    blockId: 5,
    title: 'Взаимодействие с заказчиком',
    questions: [
      { id: 1, text: 'Как ты оцениваешь навыки коммуникации с заказчиком?' },
    ],
  },
  {
    blockId: 6,
    title: 'Организация обучения',
    questions: [
      { id: 1, text: 'Насколько хорошо ты организуешь учебный процесс?' },
    ],
  },
  {
    blockId: 7,
    title: 'Оценка результатов обучения',
    questions: [
      { id: 1, text: 'Как ты оцениваешь навыки измерения результатов?' },
    ],
  },
  {
    blockId: 8,
    title: 'Визуализация',
    questions: [
      { id: 1, text: 'Насколько уверенно ты используешь визуализацию в обучении?' },
    ],
  },
  {
    blockId: 9,
    title: 'Работа с искусственным интеллектом',
    questions: [
      { id: 1, text: 'Как ты оцениваешь свои навыки работы с ИИ-инструментами?' },
    ],
  },
];

// GET /api/diagnostics/blocks — получить все блоки с вопросами
export async function getDiagnosticBlocks(_req: Request, res: Response) {
  return res.json(DIAGNOSTIC_BLOCKS);
}

// GET /api/diagnostics/progress — прогресс пользователя по блокам
export async function getDiagnosticProgress(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const answers = await db.query.trainerSelfDiagnostics.findMany({
      where: eq(trainerSelfDiagnostics.userId, user.id),
    });

    // Группируем по блокам
    const blockProgress = DIAGNOSTIC_BLOCKS.map((block) => {
      const blockAnswers = answers.filter((a) => a.blockId === block.blockId);
      const answeredCount = blockAnswers.length;
      const totalCount = block.questions.length;

      return {
        blockId: block.blockId,
        title: block.title,
        answeredCount,
        totalCount,
        isComplete: answeredCount >= totalCount,
        averageScore: blockAnswers.length > 0
          ? Math.round(blockAnswers.reduce((sum, a) => sum + a.score, 0) / blockAnswers.length * 10) / 10
          : null,
      };
    });

    const completedBlocks = blockProgress.filter((b) => b.isComplete).length;

    return res.json({
      totalBlocks: DIAGNOSTIC_BLOCKS.length,
      completedBlocks,
      blocks: blockProgress,
    });
  } catch (error) {
    console.error('Error fetching diagnostic progress:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/diagnostics/answer — сохранить ответ на вопрос
export async function saveDiagnosticAnswer(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const { blockId, questionId, score } = req.body;

    // Валидация
    const block = DIAGNOSTIC_BLOCKS.find((b) => b.blockId === blockId);
    if (!block) {
      return res.status(400).json({ error: `Block ${blockId} not found` });
    }

    const question = block.questions.find((q) => q.id === questionId);
    if (!question) {
      return res.status(400).json({ error: `Question ${questionId} in block ${blockId} not found` });
    }

    if (typeof score !== 'number' || score < 1 || score > 5) {
      return res.status(400).json({ error: 'Score must be between 1 and 5' });
    }

    // Upsert (если уже отвечал — обновляем)
    const existing = await db.query.trainerSelfDiagnostics.findFirst({
      where: and(
        eq(trainerSelfDiagnostics.userId, user.id),
        eq(trainerSelfDiagnostics.blockId, blockId),
        eq(trainerSelfDiagnostics.questionId, questionId),
      ),
    });

    let answer;
    if (existing) {
      [answer] = await db.update(trainerSelfDiagnostics)
        .set({ score, updatedAt: new Date() })
        .where(eq(trainerSelfDiagnostics.id, existing.id))
        .returning();
    } else {
      [answer] = await db.insert(trainerSelfDiagnostics).values({
        userId: user.id,
        blockId,
        questionId,
        score,
      }).returning();
    }

    // Проверяем, завершён ли блок
    const blockAnswers = await db.query.trainerSelfDiagnostics.findMany({
      where: and(
        eq(trainerSelfDiagnostics.userId, user.id),
        eq(trainerSelfDiagnostics.blockId, blockId),
      ),
    });

    const isBlockComplete = blockAnswers.length >= block.questions.length;

    // Если блок завершён — начисляем баллы (только один раз)
    let pointsAwarded = 0;
    if (isBlockComplete && !existing) {
      // Проверяем, не начисляли ли уже за этот блок
      const allBlockAnswers = await db.query.trainerSelfDiagnostics.findMany({
        where: and(
          eq(trainerSelfDiagnostics.userId, user.id),
          eq(trainerSelfDiagnostics.blockId, blockId),
        ),
      });
      // Начисляем только если все ответы в блоке новые (ни одного не было до)
      if (allBlockAnswers.length === block.questions.length) {
        const result = await awardPoints({
          userId: user.id,
          points: 20,
          source: 'self_diagnostic',
          sourceId: answer.id,
        });
        pointsAwarded = 20;
      }
    }

    // Проверяем, завершена ли вся диагностика
    const allAnswers = await db.query.trainerSelfDiagnostics.findMany({
      where: eq(trainerSelfDiagnostics.userId, user.id),
    });

    const allBlocksComplete = DIAGNOSTIC_BLOCKS.every((b) => {
      const bAnswers = allAnswers.filter((a) => a.blockId === b.blockId);
      return bAnswers.length >= b.questions.length;
    });

    return res.json({
      answer,
      blockComplete: isBlockComplete,
      allBlocksComplete,
      pointsAwarded,
    });
  } catch (error) {
    console.error('Error saving diagnostic answer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/diagnostics/results — результаты самодиагностики
export async function getDiagnosticResults(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const answers = await db.query.trainerSelfDiagnostics.findMany({
      where: eq(trainerSelfDiagnostics.userId, user.id),
    });

    const results = DIAGNOSTIC_BLOCKS.map((block) => {
      const blockAnswers = answers.filter((a) => a.blockId === block.blockId);
      return {
        blockId: block.blockId,
        title: block.title,
        questions: block.questions.map((q) => {
          const answer = blockAnswers.find((a) => a.questionId === q.id);
          return {
            questionId: q.id,
            text: q.text,
            score: answer?.score || null,
          };
        }),
        averageScore: blockAnswers.length > 0
          ? Math.round(blockAnswers.reduce((sum, a) => sum + a.score, 0) / blockAnswers.length * 10) / 10
          : null,
      };
    });

    return res.json(results);
  } catch (error) {
    console.error('Error fetching diagnostic results:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}