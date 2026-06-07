import { db } from '../db/db.js';
import { users, pointsHistory } from '../db/schema.js';
import { eq, sql } from 'drizzle-orm';

/**
 * Типы источников начисления баллов.
 */
export type PointsSource =
  | 'reflection_question'
  | 'task'
  | 'exchange_answer'
  | 'checkin'
  | 'self_diagnostic'
  | 'manual';

/**
 * Границы уровней рефлексии (по накопленным reflectionPoints).
 * Уровень 1: 0-49 баллов
 * Уровень 2: 50-99 баллов
 * Уровень 3: 100-149 баллов
 * Уровень 4: 150-199 баллов
 * Уровень 5: 200+ баллов
 */
export const REFLECTION_LEVEL_THRESHOLDS = [
  { level: 1, minPoints: 0 },
  { level: 2, minPoints: 50 },
  { level: 3, minPoints: 100 },
  { level: 4, minPoints: 150 },
  { level: 5, minPoints: 200 },
];

/**
 * Рассчитать уровень рефлексии на основе накопленных баллов.
 */
export async function calculateReflectionLevel(reflectionPoints: number): Promise<number> {
  const { getReflectionLevelThresholds, calculateLevelFromThresholds } = await import('./settings.service.js');
  const thresholds = await getReflectionLevelThresholds();
  return calculateLevelFromThresholds(reflectionPoints, thresholds);
}

/** Синхронный расчёт с дефолтными порогами (для обратной совместимости). */
export function calculateReflectionLevelSync(reflectionPoints: number): number {
  let level = 1;
  for (const threshold of REFLECTION_LEVEL_THRESHOLDS) {
    if (reflectionPoints >= threshold.minPoints) level = threshold.level;
  }
  return level;
}

/**
 * Основная функция начисления баллов.
 * - Записывает транзакцию в points_history
 * - Обновляет users.points (общие баллы)
 * - Если источник относится к рефлексии — обновляет users.reflectionPoints
 * - Пересчитывает users.reflectionLevel
 *
 * @param userId — ID пользователя
 * @param points — количество баллов (положительное = начисление, отрицательное = списание)
 * @param source — источник начисления
 * @param sourceId — ID связанной сущности (ответа, чекина и т.д.)
 * @param comment — комментарий (обязателен для manual)
 * @param isReflectionPoints — если true, баллы идут в reflectionPoints (для рефлексии)
 */
export async function awardPoints(params: {
  userId: number;
  points: number;
  source: PointsSource;
  sourceId?: number;
  comment?: string;
  isReflectionPoints?: boolean;
}) {
  const { userId, points: pointsAmount, source, sourceId, comment, isReflectionPoints } = params;

  // Определяем, какие баллы обновлять
  const isReflection = isReflectionPoints || source === 'reflection_question';

  // Записываем транзакцию
  const [historyRecord] = await db.insert(pointsHistory).values({
    userId,
    points: pointsAmount,
    source,
    sourceId: sourceId || null,
    comment: comment || null,
  }).returning();

  // Обновляем общие баллы пользователя
  if (!isReflection) {
    await db.update(users)
      .set({
        points: sql`${users.points} + ${pointsAmount}`,
      })
      .where(eq(users.id, userId));
  }

  // Обновляем баллы рефлексии + пересчитываем уровень
  if (isReflection) {
    // Получаем актуальные reflectionPoints
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { reflectionPoints: true },
    });

    if (user) {
      const newReflectionPoints = user.reflectionPoints + pointsAmount;
      const newLevel = await calculateReflectionLevel(newReflectionPoints);

      await db.update(users)
        .set({
          reflectionPoints: newReflectionPoints,
          reflectionLevel: newLevel,
          // Также начисляем общие баллы за рефлексию
          points: sql`${users.points} + ${pointsAmount}`,
        })
        .where(eq(users.id, userId));

      // Если уровень повысился — отправляем push-уведомление
      if (newLevel > calculateReflectionLevelSync(user.reflectionPoints)) {
        // Асинхронно отправляем уведомление (не блокируем ответ)
        try {
          const { notifyReflectionLevelUp } = await import('./notifications.service.js');
          notifyReflectionLevelUp(userId, newLevel).catch((err) =>
            console.error('❌ Level up notification failed:', err)
          );
        } catch (err) {
          // Сервис уведомлений может быть не подключён — это не критично
        }

        return {
          historyRecord,
          levelUp: true,
          newLevel,
          reflectionPoints: newReflectionPoints,
        };
      }
    }
  }

  return {
    historyRecord,
    levelUp: false,
  };
}

/**
 * Получить историю баллов пользователя.
 */
export async function getPointsHistory(userId: number, limit = 50, offset = 0) {
  const history = await db.query.pointsHistory.findMany({
    where: eq(pointsHistory.userId, userId),
    orderBy: (history, { desc }) => [desc(history.createdAt)],
    limit,
    offset,
  });

  const total = await db.select({ count: sql<number>`count(*)` })
    .from(pointsHistory)
    .where(eq(pointsHistory.userId, userId));

  return {
    items: history,
    total: Number(total[0]?.count || 0),
    limit,
    offset,
  };
}

/**
 * Ручная корректировка баллов администратором.
 * Требует обязательного комментария.
 */
export async function adjustPointsManually(params: {
  userId: number;
  points: number;
  comment: string;
  adminUserId: number;
}) {
  const { userId, points: pointsAmount, comment, adminUserId } = params;

  if (!comment || comment.trim().length === 0) {
    throw new Error('Comment is required for manual points adjustment');
  }

  return awardPoints({
    userId,
    points: pointsAmount,
    source: 'manual',
    comment: `[Admin #${adminUserId}] ${comment}`,
    isReflectionPoints: false,
  });
}