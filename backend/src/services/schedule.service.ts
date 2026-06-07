import { db } from '../db/db.js';
import { events } from '../db/schema.js';
import { and, gte, lte, or, eq, sql } from 'drizzle-orm';

/**
 * Определяет, какое событие идёт прямо сейчас по московскому времени.
 * Возвращает событие с пометкой isNow = true.
 */
export async function getCurrentEvent() {
  const now = new Date();
  const mskTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));

  const currentEvents = await db.query.events.findMany({
    where: and(
      lte(events.startTime, mskTime),
      gte(events.endTime, mskTime),
    ),
  });

  return currentEvents.length > 0 ? currentEvents[0] : null;
}

/**
 * Получить расписание с фильтрацией по дате и треку.
 */
export async function getEventsByDateAndTrack(params: {
  date: string; // 'YYYY-MM-DD'
  track: string | null; // трек пользователя или null для "Все"
  isTrackFilterAll?: boolean; // true = показать все события
}) {
  const { date, track, isTrackFilterAll } = params;

  const startOfDay = new Date(date + 'T00:00:00+03:00');
  const endOfDay = new Date(date + 'T23:59:59+03:00');

  // Базовый фильтр по дате
  const dateFilter = and(
    gte(events.startTime, startOfDay),
    lte(events.startTime, endOfDay),
  );

  // Фильтр по треку
  const trackFilter = isTrackFilterAll
    ? dateFilter // показать все
    : track
      ? and(
          dateFilter,
          or(
            eq(events.track, track),
            eq(events.track, 'all'),
            sql`${events.track} IS NULL`,
          ),
        )
      : and(
          dateFilter,
          or(
            eq(events.track, 'all'),
            sql`${events.track} IS NULL`,
          ),
        );

  const scheduleEvents = await db.query.events.findMany({
    where: trackFilter,
    orderBy: (events, { asc }) => [asc(events.startTime)],
  });

  // Определяем текущий блок "Сейчас"
  const nowMsk = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));
  const nowEvent = scheduleEvents.find(
    (e) => new Date(e.startTime) <= nowMsk && new Date(e.endTime) >= nowMsk,
  );

  return scheduleEvents.map((event) => ({
    ...event,
    isNow: nowEvent?.id === event.id,
  }));
}