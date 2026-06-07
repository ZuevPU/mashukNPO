# План разработки VK Mini App «Форум НФО»

## ✅ Этап 1: Инициализация и База данных — ВЫПОЛНЕН
- [x] Изучены ТЗ и дизайн-прототип index.html
- [x] Создана структура монорепозитория /backend + /frontend
- [x] Разработана схема БД (16 таблиц + relations) на Drizzle ORM
- [x] Настроены package.json, tsconfig.json, drizzle.config.ts
- [x] Инициализирован базовый Express-сервер и React-приложение с VK Bridge
- [x] Установлены все зависимости npm

---

## 📋 Этап 2: Backend — API и Бизнес-логика
**Цель:** Полноценный REST API с авторизацией, контроллерами, сервисами и middleware.

### 2.1 Middleware авторизации
- **Файл:** [`backend/src/middleware/auth.ts`](backend/src/middleware/)
- **Задача:** Проверка VK Launch Params (подпись, VK ID). Извлечение пользователя из БД или создание нового (прозрачная регистрация).
- **Выход:** `req.user` с данными пользователя для всех следующих запросов.

### 2.2 API-роутинг
Создать единый роутер в [`backend/src/routes/index.ts`](backend/src/routes/), который объединит все подроуты:

| Роут | Контроллер | Описание |
|------|-----------|---------|
| `GET /api/users/me` | [`users.controller.ts`](backend/src/controllers/) | Профиль текущего пользователя |
| `PATCH /api/users/me` | — | Редактирование имени |
| `GET /api/events` | [`schedule.controller.ts`](backend/src/controllers/) | Расписание (фильтр по дню + треку) |
| `GET /api/reflections` | [`reflections.controller.ts`](backend/src/controllers/) | Вопросы рефлексии (доступные пользователю) |
| `POST /api/reflections/:id/answer` | — | Отправить ответ на рефлексию |
| `GET /api/tasks` | [`tasks.controller.ts`](backend/src/controllers/) | Список заданий |
| `POST /api/tasks/:id/submit` | — | Выполнить задание (текст + фото) |
| `GET /api/exchange/questions` | [`exchange.controller.ts`](backend/src/controllers/) | Лента вопросов обмена опытом |
| `POST /api/exchange/questions` | — | Задать вопрос |
| `POST /api/exchange/questions/:id/answer` | — | Ответить на вопрос |
| `GET /api/rating` | [`rating.controller.ts`](backend/src/controllers/) | Рейтинг (мой трек / общий) |
| `GET /api/checkins` | [`checkin.controller.ts`](backend/src/controllers/) | История чекинов |
| `POST /api/checkins` | — | Пройти чекин |
| `GET /api/nfo-day` | — | Вопрос дня (текущий) |
| `POST /api/nfo-day/answer` | — | Ответить на вопрос дня |
| `GET /api/diagnostics` | — | Самодиагностика (блоки/вопросы) |
| `POST /api/diagnostics` | — | Сохранить ответ самодиагностики |
| `GET /api/points/history` | — | История баллов |
| `POST /api/broadcasts` (admin) | [`admin.controller.ts`](backend/src/controllers/) | Отправить рассылку |

### 2.3 Сервисы (бизнес-логика)
Вынести все вычисления в отдельные сервисы:

- **`points.service.ts`** — начисление баллов при любом action, запись в `points_history`
- **`reflection.service.ts`** — расчёт уровня рефлексии (по накопленным `reflectionPoints`)
- **`schedule.service.ts`** — определение текущего блока («Сейчас») по московскому времени
- **`exchange.service.ts`** — модерация вопросов, рассылка по слотам
- **`rating.service.ts`** — построение рейтинговых таблиц (по треку / общий)

### 2.4 Административные роуты
- **CRUD** для всех сущностей (events, tasks, reflection_questions, etc.)
- **Проверка заданий** (изменение статуса task_submissions)
- **Ручная корректировка баллов** (points_history source = 'manual')
- **Экспорт** (генерация CSV/Excel)

---

## 📋 Этап 3: Frontend — Экраны приложения

### 3.1 Адаптация VKUI-маршрутизации
- Обновить [`frontend/src/App.tsx`](frontend/src/App.tsx) до полноценного роутинга VKUI
- Использовать `Epic` + `Tabbar` для нижней навигации (5 табов из дизайна)

### 3.2 Панели (экраны) — по порядку разработки

| # | Экран | Файл панели | Что реализовать |
|---|-------|-----------|----------------|
| 1 | **Приветствие + Регистрация** | [`panels/Onboarding.tsx`](frontend/src/panels/) | Welcome-экран, форма с именем + выбор трека (один раз) |
| 2 | **Главная** | [`panels/Home.tsx`](frontend/src/panels/) | Приветствие, карточка участника, текущий блок, плашки-разделы, прогресс |
| 3 | **Программа** | [`panels/Schedule.tsx`](frontend/src/panels/) | Вкладки по дням, карточки событий, теги «Сейчас», «Общее» / трек |
| 4 | **Обмен опытом** | [`panels/Exchange.tsx`](frontend/src/panels/) | Лента вопросов, форма вопроса, входящий вопрос, ответы, пропуск |
| 5 | **Вопросы рефлексии** | [`panels/Questions.tsx`](frontend/src/panels/) | Список вопросов, текстовый ответ, статусы (зелёная галочка / замок) |
| 6 | **Задания** | [`panels/Tasks.tsx`](frontend/src/panels/) | Карточки заданий, форма выполнения, прикрепление фото, статусы |
| 7 | **Рейтинг** | [`panels/Rating.tsx`](frontend/src/panels/) | Мои баллы, прогресс-бар, вкладки «Мой трек» / «Все», список |
| 8 | **Уровень рефлексии** | [`panels/ReflectionLevel.tsx`](frontend/src/panels/) | Название уровня, иконка, прогресс-бар до следующего |
| 9 | **Чекин состояния** | [`panels/StateCheckin.tsx`](frontend/src/panels/) | Выбор эмоции, шкала энергии 0-10, комментарий, история чекинов |
| 10 | **Вопрос дня** | [`panels/NfoDayReflection.tsx`](frontend/src/panels/) | Текстовый ответ + мультивыбор до 3 факторов |
| 11 | **Самодиагностика** | [`panels/SelfDiagnostic.tsx`](frontend/src/panels/) | Стартовый экран, прогресс по блокам, вопросы с оценкой 1-5 |
| 12 | **Настройки** | [`panels/Settings.tsx`](frontend/src/panels/) | Профиль, редактирование имени, уведомления, «О приложении» |

### 3.3 API-клиент
- **Файл:** [`frontend/src/api/client.ts`](frontend/src/api/)
- Функции для каждого эндпоинта: `fetchEvents()`, `submitReflection()`, `getRating()`, и т.д.
- Использовать `fetch` с base URL из конфига

### 3.4 Стейт-менеджмент
- **Файл:** [`frontend/src/store/userStore.ts`](frontend/src/store/)
- Zustand или React Context: хранение профиля пользователя, токена/сессии, текущих данных

---

## 📋 Этап 4: Интеграция и Пуш-уведомления

### 4.1 VK Bridge интеграции
- `VKWebAppInit` — инициализация
- `VKWebAppGetUserInfo` — получение данных пользователя
- `VKWebAppGetLaunchParams` — получение sign для авторизации backend
- `VKWebAppAllowNotifications` — запрос разрешения на push

### 4.2 Push-уведомления (VK API)
- Настройка Callback API сообщества для отправки сообщений
- Сервис пушей на бэкенде: отправка через VK API при наступлении событий
- Триггеры: новый вопрос, задание, результат проверки, чекин, повышение уровня рефлексии

---

## 📋 Этап 5: Административная панель

- Отдельный вход для админов (проверка `role === 'admin'`)
- Экраны: Участники, Расписание, Вопросы, Задания, Обмен опытом, Рейтинг, Рассылки, Настройки
- CRUD-формы для всех сущностей
- Таблицы с фильтрацией по треку, дню
- Кнопки: «Выгрузить в CSV/Excel»

---

## 🗺️ Рекомендуемый порядок выполнения

```
Неделя 1: Этап 2 (Backend) — Auth Middleware + CRUD для Users и Events
Неделя 2: Этап 2 (Backend) — Reflections, Tasks, Exchange (сервисы + баллы)
Неделя 3: Этап 3 (Frontend) — Онбординг, Главная, Программа, Вопросы
Неделя 4: Этап 3 (Frontend) — Задания, Обмен опытом, Рейтинг
Неделя 5: Этап 3 (Frontend) — Чекины, Вопрос дня, Самодиагностика, Настройки
Неделя 6: Этап 4 + Этап 5 — Push-уведомления, Админка, экспорт
```

> ⚠️ **Уровни рефлексии (уточнение):**
> Как мы обсуждали, расчёт будет по накопленным `reflectionPoints` (не общие баллы).
> Нужно будет определить границы: Ур1: 0-49, Ур2: 50-99, Ур3: 100-149, Ур4: 150-199, Ур5: 200+.
> Эти границы можно хранить в `system_settings`.