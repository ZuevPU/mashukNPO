import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { stateCheckins } from '../db/schema.js';
import { eq, desc } from 'drizzle-orm';
import { awardPoints } from '../services/points.service.js';

// GET /api/checkins — история чекинов
export async function getCheckins(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const checkins = await db.query.stateCheckins.findMany({
      where: eq(stateCheckins.userId, user.id),
      orderBy: [desc(stateCheckins.createdAt)],
      limit: 50,
    });

    return res.json(checkins);
  } catch (error) {
    console.error('Error fetching checkins:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/checkins — пройти чекин
export async function createCheckin(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const { emotion, energyLevel, comment } = req.body;

    // Валидация эмоции
    const validEmotions = [
      'тревога', 'растерянность', 'скука', 'раздражение', 'усталость',
      'спокойствие', 'интерес', 'вовлечённость', 'воодушевление', 'радость', 'гордость',
    ];

    if (!emotion || !validEmotions.includes(emotion)) {
      return res.status(400).json({
        error: `Invalid emotion. Must be one of: ${validEmotions.join(', ')}`,
      });
    }

    // Валидация энергии
    const energy = Number(energyLevel);
    if (isNaN(energy) || energy < 0 || energy > 10) {
      return res.status(400).json({ error: 'Energy level must be between 0 and 10' });
    }

    const [checkin] = await db.insert(stateCheckins).values({
      userId: user.id,
      emotion,
      energyLevel: energy,
      comment: comment || null,
    }).returning();

    // Начисляем баллы за чекин
    const pointsResult = await awardPoints({
      userId: user.id,
      points: 5, // настраиваемое значение
      source: 'checkin',
      sourceId: checkin.id,
    });

    return res.status(201).json({
      checkin,
      pointsAwarded: 5,
    });
  } catch (error) {
    console.error('Error creating checkin:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}