import { Request, Response, NextFunction } from 'express';
import { db } from '../db/db.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

// Расширяем Express Request
declare global {
  namespace Express {
    interface Request {
      user?: typeof users.$inferSelect;
      vkUserId?: number;
    }
  }
}

/**
 * Парсинг VK Launch Params из query-строки.
 * В VK Mini Apps параметры приходят в query(?),
 * а также могут быть переданы в заголовке X-VK-Params.
 */
function parseVkLaunchParams(req: Request): Record<string, string> {
  let paramsStr = '';

  // Пытаемся достать из query
  if (req.query.vk_params && typeof req.query.vk_params === 'string') {
    paramsStr = req.query.vk_params;
  }

  // Пытаемся достать из заголовка
  const headerParams = req.headers['x-vk-params'];
  if (headerParams && typeof headerParams === 'string') {
    paramsStr = headerParams;
  }

  if (!paramsStr) {
    // Пробуем распарсить vk_* параметры напрямую из query
    const vkParams: Record<string, string> = {};
    for (const [key, val] of Object.entries(req.query)) {
      if (key.startsWith('vk_') && typeof val === 'string') {
        vkParams[key.replace('vk_', '')] = val;
      }
    }
    if (Object.keys(vkParams).length > 0) {
      return normalizeVkParams(vkParams);
    }
    return {};
  }

  // Декодируем URL-encoded строку параметров
  const params: Record<string, string> = {};
  const decoded = decodeURIComponent(paramsStr);
  const parts = decoded.split('&');
  for (const part of parts) {
    const [key, ...rest] = part.split('=');
    if (key) {
      params[key] = rest.join('=');
    }
  }
  return normalizeVkParams(params);
}

function normalizeVkParams(params: Record<string, string>): Record<string, string> {
  const normalized: Record<string, string> = { ...params };
  for (const [key, val] of Object.entries(params)) {
    if (key.startsWith('vk_')) {
      const shortKey = key.slice(3);
      if (!normalized[shortKey]) normalized[shortKey] = val;
    }
  }
  return normalized;
}

/**
 * Проверка HMAC-подписи VK Launch Params.
 * VK подписывает параметры секретным ключом приложения.
 */
function verifyVkSign(params: Record<string, string>, appSecret: string): boolean {
  if (!appSecret) {
    return process.env.NODE_ENV !== 'production';
  }

  const receivedSign = params.sign || params.vk_sign;
  if (!receivedSign) return false;

  const forSign: Record<string, string> = {};
  for (const [key, val] of Object.entries(params)) {
    if (key === 'sign' || key === 'vk_sign' || key === 'vk_access_token_settings') continue;
    const signKey = key.startsWith('vk_') ? key : `vk_${key}`;
    forSign[signKey] = val;
  }

  const queryString = Object.keys(forSign)
    .sort()
    .map((key) => `${key}=${forSign[key]}`)
    .join('&');

  const computed = crypto
    .createHmac('sha256', appSecret)
    .update(queryString)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return computed === receivedSign;
}

/**
 * Middleware авторизации через VK Launch Params.
 * Прозрачно идентифицирует пользователя и создаёт его в БД если нужно.
 */
export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const params = parseVkLaunchParams(req);

    if (!params.user_id) {
      // Если параметров VK нет — возможно, разработка без VK
      // Используем тестового пользователя или заглушку
      console.log('⚪ No VK params found — using dev mode');

      // Dev-режим: передаём тестовый user_id через query
      const devUserId = req.query._dev_user_id
        ? Number(req.query._dev_user_id)
        : 123456789;

      // Ищем или создаём тестового пользователя
      let user = await db.query.users.findFirst({
        where: eq(users.vkId, String(devUserId)),
      });

      if (!user) {
        const [newUser] = await db.insert(users).values({
          vkId: String(devUserId),
          firstName: 'Тестовый',
          lastName: 'Пользователь',
          role: 'participant',
          track: 'НФО и образование',
        }).returning();
        user = newUser;
        console.log(`🟢 Created dev user #${user.id} (VK ID: ${devUserId})`);
      } else {
        // Обновляем lastActiveAt
        await db.update(users)
          .set({ lastActiveAt: new Date() })
          .where(eq(users.id, user.id));
        console.log(`🔵 Dev user #${user.id} authenticated`);
      }

      req.user = user;
      req.vkUserId = devUserId;
      return next();
    }

    // Продакшн-режим: парсим параметры VK
    const vkUserId = Number(params.vk_user_id || params.user_id);
    const vkSign = params.sign || params.vk_sign;
    const vkIsAdmin = params.is_admin === '1';

    // Верифицируем подпись
    const appSecret = process.env.VK_APP_SECRET || '';
    if (!verifyVkSign(params, appSecret)) {
      return res.status(401).json({ error: 'Invalid VK sign' });
    }

    // Ищем или создаём пользователя
    let user = await db.query.users.findFirst({
      where: eq(users.vkId, String(vkUserId)),
    });

    if (!user) {
      // Первый вход — создаём профиль с базовыми данными
      const [newUser] = await db.insert(users).values({
        vkId: String(vkUserId),
        firstName: 'Участник',
        lastName: '',
        role: vkIsAdmin ? 'admin' : 'participant',
        track: null, // трек выберет при регистрации
      }).returning();
      user = newUser;
      console.log(`🟢 Created new user #${user.id} (VK ID: ${vkUserId})`);
    } else {
      // Обновляем время последнего входа
      await db.update(users)
        .set({ lastActiveAt: new Date() })
        .where(eq(users.id, user.id));
      console.log(`🔵 User #${user.id} authenticated`);
    }

    req.user = user;
    req.vkUserId = vkUserId;
    next();
  } catch (error) {
    console.error('❌ Auth middleware error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
}

export default authMiddleware;