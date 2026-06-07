/**
 * Наполнение БД демо-контентом для форума.
 * Запуск: npm run db:seed
 */
import 'dotenv/config';
import { db } from '../src/db/db.js';
import { events, tasks, reflectionQuestions, systemSettings } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

const FORUM_START = new Date('2025-06-18T07:00:00+03:00');

function dayOffset(hours: number): Date {
  return new Date(FORUM_START.getTime() + hours * 60 * 60 * 1000);
}

async function seed() {
  console.log('Seeding database...');

  const existingEvents = await db.query.events.findMany({ limit: 1 });
  if (existingEvents.length === 0) {
    await db.insert(events).values([
      {
        title: 'Открытие форума',
        description: 'Пленарное заседание',
        startTime: dayOffset(0),
        endTime: dayOffset(2),
        place: 'Главный зал',
        track: 'all',
        isKeyBlock: true,
      },
      {
        title: 'Мастер-класс: НФО и образование',
        description: 'Практическая сессия',
        startTime: dayOffset(3),
        endTime: dayOffset(5),
        place: 'Зал А',
        track: 'НФО и образование',
        isKeyBlock: false,
      },
      {
        title: 'Рефлексия дня',
        description: 'Групповая дискуссия',
        startTime: dayOffset(8),
        endTime: dayOffset(9),
        place: 'Зал B',
        track: 'all',
        isKeyBlock: false,
      },
      {
        title: 'Итоги дня 1',
        description: 'Подведение итогов',
        startTime: dayOffset(10),
        endTime: dayOffset(11),
        place: 'Главный зал',
        track: 'all',
        isKeyBlock: true,
      },
    ]);
    console.log('  + events');
  }

  const existingTasks = await db.query.tasks.findMany({ limit: 1 });
  if (existingTasks.length === 0) {
    await db.insert(tasks).values([
      {
        title: 'Знакомство с программой',
        description: 'Изучи расписание своего трека и напиши, какие сессии тебе наиболее интересны.',
        points: 15,
        deadline: dayOffset(24),
        track: null,
        allowMultiple: false,
        autoApprove: false,
      },
      {
        title: 'Рефлексия после первого дня',
        description: 'Опиши 3 главных инсайта первого дня форума.',
        points: 20,
        deadline: dayOffset(30),
        track: null,
        allowMultiple: false,
        autoApprove: false,
      },
    ]);
    console.log('  + tasks');
  }

  const existingReflections = await db.query.reflectionQuestions.findMany({ limit: 1 });
  if (existingReflections.length === 0) {
    await db.insert(reflectionQuestions).values([
      {
        text: 'Что для тебя было самым ценным сегодня?',
        type: 'daily',
        track: 'all',
        publishTime: dayOffset(9),
        points: 10,
      },
      {
        text: 'Какой вопрос ты бы задал спикеру?',
        type: 'track',
        track: 'all',
        publishTime: dayOffset(12),
        points: 10,
      },
    ]);
    console.log('  + reflection questions');
  }

  const settings = [
    { key: 'reflection_level_thresholds', value: [0, 50, 100, 150, 200] },
    { key: 'exchange_answer_points', value: 10 },
  ];

  for (const s of settings) {
    const existing = await db.query.systemSettings.findFirst({
      where: eq(systemSettings.key, s.key),
    });
    if (!existing) {
      await db.insert(systemSettings).values(s);
      console.log(`  + setting: ${s.key}`);
    }
  }

  console.log('Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
