import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import routes from './routes/index.js';
import { initNotificationTriggers } from './services/notificationTriggers.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
const corsOrigins = process.env.CORS_ORIGINS?.split(',').filter(Boolean);
app.use(
  cors(
    corsOrigins?.length
      ? { origin: corsOrigins }
      : {
          origin: [
            /^https:\/\/.*\.vk\.com$/,
            /^https:\/\/.*\.userapi\.com$/,
            /^http:\/\/localhost(:\d+)?$/,
          ],
        }
  )
);
app.use(express.json({ limit: '10mb' })); // для фото base64

// Health check (без авторизации)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Все API-роуты
app.use('/api', routes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Обработка ошибок
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 NFO Forum API running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`);

  // Инициализация триггеров уведомлений
  if (process.env.DISABLE_NOTIFICATIONS !== 'true') {
    initNotificationTriggers();
  } else {
    console.log('🔕 Notifications disabled (DISABLE_NOTIFICATIONS=true)');
  }
});