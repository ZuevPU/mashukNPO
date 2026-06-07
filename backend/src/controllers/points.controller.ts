import { Request, Response } from 'express';
import { getPointsHistory } from '../services/points.service.js';

export async function getMyPointsHistory(req: Request, res: Response) {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    const history = await getPointsHistory(req.user!.id, limit, offset);
    return res.json(history);
  } catch (error) {
    console.error('Error fetching points history:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
