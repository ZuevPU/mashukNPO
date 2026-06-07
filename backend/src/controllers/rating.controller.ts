import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { users } from '../db/schema.js';
import { eq, desc, sql } from 'drizzle-orm';

// GET /api/rating/track — рейтинг по треку
export async function getTrackRating(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const track = req.query.track as string || user.track;
    if (!track) {
      return res.status(400).json({ error: 'Track is required' });
    }

    const rating = await db.query.users.findMany({
      where: eq(users.track, track),
      columns: {
        id: true,
        firstName: true,
        lastName: true,
        track: true,
        points: true,
      },
      orderBy: [desc(users.points)],
    });

    const myPosition = rating.findIndex((u) => u.id === user.id) + 1;

    return res.json({
      track,
      myPosition: myPosition || null,
      myPoints: user.points,
      participants: rating.map((u, i) => ({
        position: i + 1,
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        points: u.points,
        isMe: u.id === user.id,
      })),
    });
  } catch (error) {
    console.error('Error fetching track rating:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/rating/all — общий рейтинг
export async function getAllRating(_req: Request, res: Response) {
  try {
    const rating = await db.query.users.findMany({
      columns: {
        id: true,
        firstName: true,
        lastName: true,
        track: true,
        points: true,
      },
      orderBy: [desc(users.points)],
    });

    return res.json({
      participants: rating.map((u, i) => ({
        position: i + 1,
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        track: u.track,
        points: u.points,
      })),
    });
  } catch (error) {
    console.error('Error fetching all rating:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/rating/me — моя позиция
export async function getMyRating(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    // Позиция в треке
    const trackRating = await db.query.users.findMany({
      where: eq(users.track, user.track || ''),
      columns: { id: true, points: true },
      orderBy: [desc(users.points)],
    });

    const myTrackPosition = trackRating.findIndex((u) => u.id === user.id) + 1;

    // Общая позиция
    const allRating = await db.query.users.findMany({
      columns: { id: true, points: true },
      orderBy: [desc(users.points)],
    });

    const myAllPosition = allRating.findIndex((u) => u.id === user.id) + 1;

    // Баллы до следующего уровня рефлексии
    const nextLevelThresholds = [50, 100, 150, 200];
    const currentLevelPoints = user.reflectionLevel > 1
      ? nextLevelThresholds[user.reflectionLevel - 2]
      : 0;
    const nextLevelPoints = user.reflectionLevel < 5
      ? nextLevelThresholds[user.reflectionLevel - 1]
      : null;
    const pointsToNextLevel = nextLevelPoints
      ? nextLevelPoints - user.reflectionPoints
      : 0;

    return res.json({
      points: user.points,
      reflectionPoints: user.reflectionPoints,
      reflectionLevel: user.reflectionLevel,
      trackPosition: myTrackPosition,
      allPosition: myAllPosition,
      pointsToNextLevel: nextLevelPoints ? Math.max(0, pointsToNextLevel) : null,
      nextLevel: user.reflectionLevel < 5 ? user.reflectionLevel + 1 : null,
    });
  } catch (error) {
    console.error('Error fetching my rating:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}