import { Request, Response } from 'express';
import { db } from '../db/db.js';
import { users, pointsHistory } from '../db/schema.js';
import { eq } from 'drizzle-orm';

// GET /api/users/me — профиль текущего пользователя
export async function getMyProfile(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Получаем свежие данные из БД
    const freshUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!freshUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      id: freshUser.id,
      vkId: freshUser.vkId,
      firstName: freshUser.firstName,
      lastName: freshUser.lastName,
      role: freshUser.role,
      track: freshUser.track,
      points: freshUser.points,
      reflectionLevel: freshUser.reflectionLevel,
      reflectionPoints: freshUser.reflectionPoints,
      createdAt: freshUser.createdAt,
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// PATCH /api/users/me — редактирование профиля
export async function updateMyProfile(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { firstName, lastName, track } = req.body;

    const updateData: Record<string, unknown> = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (track !== undefined) updateData.track = track;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const [updatedUser] = await db.update(users)
      .set(updateData)
      .where(eq(users.id, user.id))
      .returning();

    return res.json({
      id: updatedUser.id,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      track: updatedUser.track,
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}