# Этап 2: Backend API — пошаговый план

## Шаг 1: Auth Middleware + VK Bridge верификация
- [ ] Создать `/backend/src/middleware/auth.ts`
  - Получение и парсинг VK Launch Params (vk_user_id, vk_app_id, sign, etc.)
  - Проверка подписи launch params (HMAC)
  - Поиск пользователя по `vkId` в БД
  - Если не найден — создание нового пользователя (прозрачная регистрация)
  - Если найден — обновление `lastActiveAt`
  - Установка `req.user` для всех последующих запросов

## Шаг 2: Routes — Users
- [ ] Создать `/backend/src/routes/users.routes.ts`
  - `GET /api/users/me` — профиль текущего пользователя
  - `PATCH /api/users/me` — редактирование имени (first_name / last_name)

## Шаг 3: Routes — Events (Расписание)
- [ ] Создать `/backend/src/routes/events.routes.ts`
  - `GET /api/events` — получить расписание (query: date, track)
  - `GET /api/events/:id` — детальная информация о событии
- [ ] Создать сервис `/backend/src/services/schedule.service.ts`
  - Определение текущего блока «Сейчас» по московскому времени

## Шаг 4: Routes — Reflections (Вопросы рефлексии)
- [ ] Создать `/backend/src/routes/reflections.routes.ts`
  - `GET /api/reflections` — вопросы, доступные пользователю (фильтр по треку + времени публикации)
  - `POST /api/reflections/:id/answer` — отправить ответ с начислением баллов

## Шаг 5: Routes — Tasks (Задания)
- [ ] Создать `/backend/src/routes/tasks.routes.ts`
  - `GET /api/tasks` — список заданий для пользователя
  - `POST /api/tasks/:id/submit` — отправить выполнение (текст + массив фото base64)
  - `GET /api/tasks/:id/submissions` — история моих выполнений

## Шаг 6: Routes — Exchange (Обмен опытом)
- [ ] Создать `/backend/src/routes/exchange.routes.ts`
  - `GET /api/exchange/questions` — лента вопросов (фильтр: all/track)
  - `POST /api/exchange/questions` — задать вопрос
  - `POST /api/exchange/questions/:id/answer` — ответить на вопрос
  - `POST /api/exchange/answers/:id/react` — поставить реакцию

## Шаг 7: Routes — Rating (Рейтинг)
- [ ] Создать `/backend/src/routes/rating.routes.ts`
  - `GET /api/rating/track?track=X` — рейтинг по треку
  - `GET /api/rating/all` — общий рейтинг
  - `GET /api/rating/me` — моя позиция

## Шаг 8: Routes — Checkins + NFO Day + Diagnostics
- [ ] Создать `/backend/src/routes/checkins.routes.ts`
  - `GET /api/checkins` — история чекинов
  - `POST /api/checkins` — пройти чекин
- [ ] Создать `/backend/src/routes/nfoDay.routes.ts`
  - `GET /api/nfo-day/questions` — текущий вопрос дня
  - `POST /api/nfo-day/answer` — ответить
- [ ] Создать `/backend/src/routes/diagnostics.routes.ts`
  - `GET /api/diagnostics/blocks` — получить блоки с вопросами
  - `POST /api/diagnostics/answer` — сохранить ответ

## Шаг 9: Points Service
- [ ] Создать `/backend/src/services/points.service.ts`
  - `awardPoints(userId, points, source, sourceId, comment?)` — начисление + запись в `points_history`
  - Автоматическое обновление `users.points` и `users.reflectionLevel`

## Шаг 10: Объединяющий роутер + Admin routes
- [ ] Создать `/backend/src/routes/index.ts` — сборка всех роутов
- [ ] Создать `/backend/src/routes/admin.routes.ts`
  - CRUD: events, tasks, reflection_questions
  - `PATCH /api/tasks/submissions/:id/review` — проверка задания
  - `POST /api/points/adjust` — ручная корректировка баллов
  - `GET /api/export/:entity` — выгрузка данных (CSV/Excel)

## Финальные задачи
- [ ] Обновить `/backend/src/index.ts` — подключить все роуты
- [ ] Проверить, что все импорты корректны и сервер запускается
