import cron from 'node-cron';
import {
  notifyKeyBlockSoon,
  notifyNewReflections,
  notifyScheduledBroadcasts,
  notifyCheckinReminder,
  notifyIncomingExchange,
} from './notifications.service.js';

/**
 * Инициализирует все cron-задачи для отправки уведомлений.
 * Запускается при старте сервера.
 *
 * Расписание:
 * - Каждую минуту: проверка ключевых блоков (за 10 мин)
 * - Каждые 5 минут: новые вопросы рефлексии + рассылки
 * - Каждые 5 минут: входящие вопросы обмена опытом
 * - Каждые 5 минут: запланированные рассылки
 * - Каждые 15 минут: напоминание о чекине (только в перерывы)
 */
export function initNotificationTriggers() {
  console.log('⏰ Initializing notification triggers...');

  // Каждую минуту — проверка ключевых блоков (за 10 минут до)
  cron.schedule('* * * * *', async () => {
    try {
      await notifyKeyBlockSoon();
    } catch (err) {
      console.error('❌ notifyKeyBlockSoon error:', err);
    }
  });

  // Каждые 5 минут — новые вопросы рефлексии
  cron.schedule('*/5 * * * *', async () => {
    try {
      await notifyNewReflections();
    } catch (err) {
      console.error('❌ notifyNewReflections error:', err);
    }
  });

  // Каждые 5 минут — входящие вопросы обмена опытом
  cron.schedule('*/5 * * * *', async () => {
    try {
      await notifyIncomingExchange();
    } catch (err) {
      console.error('❌ notifyIncomingExchange error:', err);
    }
  });

  // Каждые 5 минут — запланированные рассылки
  cron.schedule('*/5 * * * *', async () => {
    try {
      await notifyScheduledBroadcasts();
    } catch (err) {
      console.error('❌ notifyScheduledBroadcasts error:', err);
    }
  });

  // Каждые 15 минут — напоминание о чекине
  cron.schedule('*/15 * * * *', async () => {
    try {
      await notifyCheckinReminder();
    } catch (err) {
      console.error('❌ notifyCheckinReminder error:', err);
    }
  });

  console.log('✅ All notification triggers registered');
}

export default initNotificationTriggers;