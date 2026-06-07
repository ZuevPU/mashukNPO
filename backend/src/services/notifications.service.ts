import { db } from '../db/db.js';
import { users, events, reflectionQuestions, exchangeQuestions, broadcasts, taskSubmissions, tasks } from '../db/schema.js';
import { eq, and, lte, gte, sql, isNull } from 'drizzle-orm';
import 'dotenv/config';

/**
 * Типы всех возможных уведомлений.
 */
export type NotificationType =
  | 'key_block_soon'      // За 10 мин до ключевого блока
  | 'new_reflection'      // Новый вопрос рефлексии
  | 'new_task'            // Новое задание
  | 'task_reviewed'       // Результат проверки задания
  | 'incoming_exchange'   // Входящий вопрос обмена опытом
  | 'checkin_reminder'    // Напоминание о чекине
  | 'reflection_level_up' // Повышение уровня рефлексии
  | 'nfo_day_question'    // Вопрос дня
  | 'broadcast'           // Произвольная рассылка
  | 'exchange_answers_collected'; // Ответы на вопрос собраны

interface NotificationPayload {
  vkUserId: string;
  message: string;
  type: NotificationType;
  metadata?: Record<string, unknown>;
}

/**
 * Отправка сообщения через VK API Messages.
 * Если токен сообщества не настроен — логирует и пропускает.
 */
async function sendVkMessage(vkUserId: string, message: string): Promise<boolean> {
  const token = process.env.VK_GROUP_TOKEN;

  if (!token) {
    console.log(`📨 [DEV] Would send to VK ID ${vkUserId}: ${message}`);
    return true;
  }

  try {
    const params = new URLSearchParams({
      access_token: token,
      user_id: vkUserId,
      message: message,
      random_id: String(Math.floor(Math.random() * 2_000_000_000)),
      v: '5.199',
    });

    const res = await fetch(`https://api.vk.com/method/messages.send?${params}`, {
      method: 'POST',
    });

    const data = await res.json();
    if (data.error) {
      console.error(`❌ VK API error for user ${vkUserId}:`, data.error);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`❌ VK API send failed for user ${vkUserId}:`, error);
    return false;
  }
}

/**
 * Базовая функция отправки уведомления.
 * Находит пользователя по ID в БД и отправляет сообщение через VK API.
 */
export async function sendNotification(userId: number, payload: Omit<NotificationPayload, 'vkUserId'>) {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { vkId: true, firstName: true },
    });

    if (!user) {
      console.error(`❌ User #${userId} not found for notification`);
      return false;
    }

    // Персонализируем сообщение с именем
    const personalizedMsg = `👋 ${user.firstName}!\n${payload.message}`;

    const success = await sendVkMessage(user.vkId, personalizedMsg);

    if (success) {
      console.log(`✅ Notification sent to user #${userId} (${payload.type})`);
    }

    return success;
  } catch (error) {
    console.error(`❌ Failed to send notification to user #${userId}:`, error);
    return false;
  }
}

/**
 * Отправка уведомления группе пользователей (по треку или всем).
 */
export async function sendBulkNotification(
  payload: Omit<NotificationPayload, 'vkUserId'>,
  options?: { track?: string; userIds?: number[] },
) {
  let targetUsers: typeof users.$inferSelect[] = [];

  if (options?.userIds) {
    // Конкретные пользователи
    for (const id of options.userIds) {
      const user = await db.query.users.findFirst({ where: eq(users.id, id) });
      if (user) targetUsers.push(user);
    }
  } else if (options?.track) {
    // По треку
    targetUsers = await db.query.users.findMany({
      where: eq(users.track, options.track),
    });
  } else {
    // Всем участникам
    targetUsers = await db.query.users.findMany({
      where: eq(users.role, 'participant'),
    });
  }

  console.log(`📨 Sending "${payload.type}" to ${targetUsers.length} users...`);

  let sent = 0;
  for (const user of targetUsers) {
    const ok = await sendVkMessage(user.vkId, `👋 ${user.firstName}!\n${payload.message}`);
    if (ok) sent++;
  }

  console.log(`✅ Sent ${sent}/${targetUsers.length} notifications`);
  return { total: targetUsers.length, sent };
}

// ══════════════════════════════════════════════════════
// ТРИГГЕРЫ УВЕДОМЛЕНИЙ (вызываются из cron или событийно)
// ══════════════════════════════════════════════════════

/**
 * Уведомление за 10 минут до ключевого блока программы.
 */
export async function notifyKeyBlockSoon() {
  const now = new Date();
  const in10Min = new Date(now.getTime() + 10 * 60 * 1000);

  const upcomingBlocks = await db.query.events.findMany({
    where: and(
      eq(events.isKeyBlock, true),
      gte(events.startTime, now),
      lte(events.startTime, in10Min),
    ),
  });

  for (const block of upcomingBlocks) {
    // Определяем аудиторию
    const targetTrack = block.track === 'all' || !block.track ? undefined : block.track;
    const msg = `⏰ **${block.title}** начнётся через 10 минут!${block.place ? `\n📍 ${block.place}` : ''}`;

    await sendBulkNotification(
      { message: msg, type: 'key_block_soon', metadata: { eventId: block.id } },
      targetTrack ? { track: targetTrack } : undefined,
    );
  }
}

/**
 * Уведомление о новых вопросах рефлексии.
 */
export async function notifyNewReflections() {
  const now = new Date();
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);

  const newQuestions = await db.query.reflectionQuestions.findMany({
    where: and(
      gte(reflectionQuestions.publishTime, fiveMinAgo),
      lte(reflectionQuestions.publishTime, now),
    ),
  });

  for (const q of newQuestions) {
    const typeLabels: Record<string, string> = {
      entrance: '📬 Входной вопрос',
      day: '📬 Вопрос дня',
      after_block: '📬 Вопрос после блока',
      final: '📬 Итоговая рефлексия',
    };
    const label = typeLabels[q.type] || '📬 Новый вопрос';

    await sendBulkNotification(
      {
        message: `${label}\n«${q.text}»\n💰 +${q.points} баллов за ответ`,
        type: 'new_reflection',
        metadata: { questionId: q.id },
      },
      q.track && q.track !== 'all' ? { track: q.track } : undefined,
    );
  }
}

/**
 * Уведомление о входящих вопросах обмена опытом.
 */
export async function notifyIncomingExchange() {
  const now = new Date();
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);

  const newQuestions = await db.query.exchangeQuestions.findMany({
    where: and(
      eq(exchangeQuestions.status, 'approved'),
      gte(exchangeQuestions.createdAt, fiveMinAgo),
    ),
    with: { user: { columns: { firstName: true, track: true } } },
  });

  for (const q of newQuestions) {
    const targetUserIds: number[] | undefined = q.scope === 'track'
      ? undefined // sendBulkNotification по треку
      : undefined;

    await sendBulkNotification(
      {
        message: `💡 Вопрос от участника ${q.user?.firstName || 'форума'}\n«${q.text}»\n📝 Поделись своим опытом! +10 баллов за ответ`,
        type: 'incoming_exchange',
        metadata: { questionId: q.id },
      },
      q.scope === 'track' ? { track: q.user?.track || undefined } : undefined,
    );
  }
}

/**
 * Уведомление о запланированных рассылках.
 */
export async function notifyScheduledBroadcasts() {
  const now = new Date();
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);

  const pendingBroadcasts = await db.query.broadcasts.findMany({
    where: and(
      isNull(broadcasts.sentAt),
      gte(broadcasts.scheduledAt!, fiveMinAgo),
      lte(broadcasts.scheduledAt!, now),
    ),
  });

  for (const b of pendingBroadcasts) {
    await sendBulkNotification(
      { message: b.text, type: 'broadcast', metadata: { broadcastId: b.id } },
      b.targetType === 'track'
        ? { track: b.targetTracks?.[0] }
        : b.targetType === 'user' && b.targetUserId
          ? { userIds: [b.targetUserId] }
          : undefined,
    );

    // Отмечаем как отправленное
    await db.update(broadcasts)
      .set({ sentAt: now })
      .where(eq(broadcasts.id, b.id));
  }
}

/**
 * Уведомление о результате проверки задания.
 * Вызывается событийно при reviewSubmission.
 */
export async function notifyTaskReviewed(submissionId: number, status: 'approved' | 'rejected', comment?: string) {
  const submission = await db.query.taskSubmissions.findFirst({
    where: eq(taskSubmissions.id, submissionId),
    with: { task: { columns: { title: true, points: true } }, user: { columns: { id: true } } },
  });

  if (!submission || !submission.user) return;

  const statusText = status === 'approved' ? '✅ Выполнено' : '❌ Отклонено';
  let msg = `📋 Задание «${submission.task?.title}» — ${statusText}`;
  if (status === 'approved') msg += `\n💰 +${submission.task?.points} баллов`;
  if (comment) msg += `\n📝 Комментарий: ${comment}`;

  await sendNotification(submission.user.id, {
    message: msg,
    type: 'task_reviewed',
    metadata: { submissionId, status },
  });
}

/**
 * Уведомление о повышении уровня рефлексии.
 * Вызывается событийно из points.service при levelUp.
 */
export async function notifyReflectionLevelUp(userId: number, newLevel: number) {
  const levelNames = ['', 'Начал задумываться', 'Удерживаю важное', 'Соединяю опыт', 'Вижу картину целиком', 'Строю свою траекторию'];
  const levelName = levelNames[newLevel] || `${newLevel} уровень`;

  await sendNotification(userId, {
    message: `🧠 Поздравляем! Твой уровень рефлексии повышен до **${levelName}** (Уровень ${newLevel})!\nПродолжай в том же духе! 🌱`,
    type: 'reflection_level_up',
    metadata: { newLevel },
  });
}

/**
 * Напоминание о прохождении чекина (в перерывы).
 */
export async function notifyCheckinReminder() {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();

  // Перерывы: 11:00-11:15, 13:00-13:30 (обед), 16:00-16:15
  const isBreakTime =
    (hour === 11 && minute <= 15) ||
    (hour >= 13 && hour < 14) ||
    (hour === 16 && minute <= 15);

  if (!isBreakTime) return;

  const msg = hour >= 13
    ? '🌡 Обед — отличное время заметить своё состояние!\nПройди чекин за 2 минуты 🧘'
    : '🌡 Перерыв! Как ты сейчас?\nПройди чекин за 2 минуты 🧘';

  await sendBulkNotification({ message: msg, type: 'checkin_reminder' });
}