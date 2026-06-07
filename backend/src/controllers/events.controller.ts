import { Request, Response } from 'express';
import { getEventsByDateAndTrack, getCurrentEvent } from '../services/schedule.service.js';
import { db } from '../db/db.js';
import { events } from '../db/schema.js';
import { eq } from 'drizzle-orm';

// GET /api/events — расписание (date, track, all)
export async function getEvents(req: Request, res: Response) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
    const isAll = req.query.all === 'true';
    const track = isAll ? null : user.track || null;

    const schedule = await getEventsByDateAndTrack({
      date,
      track,
      isTrackFilterAll: isAll,
    });

    return res.json(schedule);
  } catch (error) {
    console.error('Error fetching events:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/events/current — текущий блок "Сейчас"
export async function getCurrentEventEndpoint(_req: Request, res: Response) {
  try {
    const currentEvent = await getCurrentEvent();
    return res.json(currentEvent || { message: 'No current event' });
  } catch (error) {
    console.error('Error fetching current event:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/events/:id — детальная информация о событии
export async function getEventById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const event = await db.query.events.findFirst({
      where: eq(events.id, id),
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    return res.json(event);
  } catch (error) {
    console.error('Error fetching event:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}