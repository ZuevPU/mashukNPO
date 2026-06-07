import { Router } from 'express';
import usersRoutes from './users.routes.js';
import eventsRoutes from './events.routes.js';
import reflectionsRoutes from './reflections.routes.js';
import tasksRoutes from './tasks.routes.js';
import exchangeRoutes from './exchange.routes.js';
import ratingRoutes from './rating.routes.js';
import checkinsRoutes from './checkins.routes.js';
import nfoDayRoutes from './nfoDay.routes.js';
import diagnosticsRoutes from './diagnostics.routes.js';
import adminRoutes from './admin.routes.js';
import pointsRoutes from './points.routes.js';

const router = Router();

// Пользовательские роуты
router.use('/users', usersRoutes);
router.use('/events', eventsRoutes);
router.use('/reflections', reflectionsRoutes);
router.use('/tasks', tasksRoutes);
router.use('/exchange', exchangeRoutes);
router.use('/rating', ratingRoutes);
router.use('/checkins', checkinsRoutes);
router.use('/nfo-day', nfoDayRoutes);
router.use('/diagnostics', diagnosticsRoutes);
router.use('/points', pointsRoutes);

// Административные роуты
router.use('/admin', adminRoutes);

export default router;