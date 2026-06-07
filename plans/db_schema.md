# Спроектированная схема базы данных для Drizzle ORM

В данном документе представлена полная схема базы данных для цифрового помощника участников «Всероссийского форума неформального образования». Схема разработана с использованием Drizzle ORM для PostgreSQL и полностью покрывает все требования ТЗ.

## Таблицы базы данных

### 1. Пользователи (`users`)
Хранит информацию об участниках и администраторах форума.
- `id` (serial, PK) — уникальный идентификатор.
- `vkId` (text, unique) — VK ID пользователя для прозрачной авторизации через VK Bridge.
- `firstName` (text) — имя участника.
- `lastName` (text) — фамилия участника.
- `role` (text) — роль пользователя (`participant` или `admin`).
- `track` (text) — один из 5 образовательных треков.
- `points` (integer) — текущие баллы участника для рейтинга.
- `reflectionLevel` (integer) — текущий уровень рефлексии (1–5).
- `reflectionPoints` (integer) — баллы, набранные исключительно за рефлексию.
- `createdAt` (timestamp) — дата регистрации.
- `lastActiveAt` (timestamp) — дата последнего входа.

### 2. Расписание / Программа (`events`)
Хранит события форума.
- `id` (serial, PK) — уникальный идентификатор.
- `title` (text) — название блока программы.
- `description` (text) — описание события.
- `startTime` (timestamp) — время начала.
- `endTime` (timestamp) — время окончания.
- `place` (text) — место проведения (аудитория / корпус).
- `track` (text) — привязка к треку (или `null`/`all` для общих событий).
- `isKeyBlock` (boolean) — флаг ключевого блока (для отправки пуш-уведомлений за 10 минут).

### 3. Вопросы рефлексии (`reflection_questions`)
Вопросы, задаваемые организаторами для смысловой фиксации.
- `id` (serial, PK) — уникальный идентификатор.
- `text` (text) — текст вопроса.
- `type` (text) — тип вопроса (`entrance` — входной, `day` — вопрос дня, `after_block` — после блока, `final` — итоговая рефлексия).
- `track` (text) — привязка к треку (или `null`/`all` для всех).
- `publishTime` (timestamp) — время, когда вопрос становится доступен участникам.
- `points` (integer) — количество баллов за ответ.

### 4. Ответы на вопросы рефлексии (`reflection_answers`)
Ответы участников на вопросы рефлексии.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — автор ответа.
- `questionId` (integer, FK -> `reflection_questions.id`) — связанный вопрос.
- `answerText` (text) — текст ответа.
- `createdAt` (timestamp) — время отправки.

### 5. Практические задания (`tasks`)
Задания, выполняемые участниками по ходу программы.
- `id` (serial, PK) — уникальный идентификатор.
- `title` (text) — название задания.
- `description` (text) — инструкция / описание.
- `points` (integer) — баллы за выполнение.
- `deadline` (timestamp) — крайний срок выполнения.
- `track` (text) — привязка к треку (или `null`/`all` для всех).
- `allowMultiple` (boolean) — флаг, разрешающий повторное выполнение.
- `autoApprove` (boolean) — автоподтверждение (статус `approved` сразу при отправке).
- `isRandomDistribution` (boolean) — флаг для рандомного распределения участников (нетворкинг-обед).

### 6. Выполнение заданий (`task_submissions`)
Ответы участников на задания.
- `id` (serial, PK) — уникальный идентификатор.
- `taskId` (integer, FK -> `tasks.id`) — связанное задание.
- `userId` (integer, FK -> `users.id`) — исполнитель.
- `answerText` (text) — текстовый ответ.
- `photos` (text array) — массив путей к загруженным фотографиям (до 3 штук).
- `status` (text) — статус проверки (`pending` — на проверке, `approved` — выполнено, `rejected` — отклонено).
- `adminComment` (text) — комментарий администратора при проверке.
- `createdAt` (timestamp) — время отправки.
- `updatedAt` (timestamp) — время обновления статуса.

### 7. Обмен опытом: Вопросы (`exchange_questions`)
Вопросы, задаваемые участниками для горизонтального обмена знаниями.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — автор вопроса.
- `text` (text) — текст вопроса.
- `scope` (text) — область видимости (`all` — всем, `track` — только своему треку).
- `status` (text) — статус модерации (`pending` — на модерации, `approved` — одобрен, `rejected` — отклонен).
- `publishTime` (timestamp) — время публикации (слот рассылки).

### 8. Обмен опытом: Ответы (`exchange_answers`)
Ответы участников на вопросы обмена опытом.
- `id` (serial, PK) — уникальный идентификатор.
- `questionId` (integer, FK -> `exchange_questions.id`) — связанный вопрос.
- `userId` (integer, FK -> `users.id`) — автор ответа.
- `answerText` (text) — текст ответа.
- `createdAt` (timestamp) — время отправки.

### 9. Обмен опытом: Реакции (`exchange_reactions`)
Реакции (лайки) на ответы в обмене опытом.
- `id` (serial, PK) — уникальный идентификатор.
- `answerId` (integer, FK -> `exchange_answers.id`) — связанный ответ.
- `userId` (integer, FK -> `users.id`) — пользователь, поставивший реакцию.
- `reactionType` (text) — тип реакции (по умолчанию `like`).

### 10. Диагностика: Чекины состояний (`state_checkins`)
Фиксация эмоционального и физического состояния участников.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — участник.
- `emotion` (text) — выбранная эмоция (одна из 11 эмоций).
- `energyLevel` (integer) — уровень физической энергии (0–10).
- `comment` (text) — необязательный свободный комментарий.
- `createdAt` (timestamp) — время прохождения чекина.

### 11. Вопрос дня: "Каким НФО было для тебя сегодня?" (`nfo_day_reflections`)
Ежевечерняя рефлексия участников.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — участник.
- `date` (date) — дата дня рефлексии.
- `answerText` (text) — свободный текстовый ответ.
- `factors` (text array) — выбранные факторы (до 3 вариантов из 15).
- `createdAt` (timestamp) — время отправки.

### 12. Самодиагностика тренера (`trainer_self_diagnostics`)
Профессиональная самооценка по 9 ключевым умениям.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — участник.
- `blockId` (integer) — номер блока умений (1–9).
- `questionId` (integer) — номер вопроса внутри блока.
- `score` (integer) — оценка (1–5).
- `createdAt` (timestamp) — время ответа.
- `updatedAt` (timestamp) — время изменения ответа.

### 13. История начисления баллов (`points_history`)
Лог всех изменений баланса баллов участников.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — участник.
- `points` (integer) — количество начисленных или списанных баллов.
- `source` (text) — источник начисления (`reflection_question`, `task`, `exchange_answer`, `checkin`, `self_diagnostic`, `manual`).
- `sourceId` (integer) — ID связанной сущности (например, ID ответа или чекина).
- `comment` (text) — комментарий (особенно важен для ручной корректировки админом).
- `createdAt` (timestamp) — время транзакции.

### 14. Рассылки и сообщения (`broadcasts`)
Лог и планировщик рассылок от организаторов.
- `id` (serial, PK) — уникальный идентификатор.
- `text` (text) — текст сообщения.
- `image` (text) — путь к прикрепленному изображению.
- `targetType` (text) — тип аудитории (`all` — всем, `track` — по трекам, `user` — конкретному пользователю).
- `targetTracks` (text array) — массив целевых треков (если применимо).
- `targetUserId` (integer, FK -> `users.id`) — целевой пользователь (если применимо).
- `scheduledAt` (timestamp) — время отложенной отправки.
- `sentAt` (timestamp) — время фактической отправки.

### 15. Обратная связь организаторам (`feedback_messages`)
Сообщения участников организаторам из раздела Настройки.
- `id` (serial, PK) — уникальный идентификатор.
- `userId` (integer, FK -> `users.id`) — автор сообщения.
- `text` (text) — текст сообщения.
- `createdAt` (timestamp) — время отправки.

### 16. Настройки системы (`system_settings`)
Динамические настройки приложения (стоимость действий в баллах, временные слоты).
- `id` (serial, PK) — уникальный идентификатор.
- `key` (text, unique) — уникальный ключ настройки.
- `value` (jsonb) — значение настройки в формате JSON.
- `updatedAt` (timestamp) — время обновления.

---

## Код схемы для Drizzle ORM (`schema.ts`)

```typescript
import { pgTable, serial, text, integer, boolean, timestamp, date, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. Users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  vkId: text('vk_id').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name'),
  role: text('role').default('participant').notNull(),
  track: text('track'),
  points: integer('points').default(0).notNull(),
  reflectionLevel: integer('reflection_level').default(1).notNull(),
  reflectionPoints: integer('reflection_points').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
});

// 2. Events (Schedule)
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  startTime: timestamp('start_time').notNull(),
  endTime: timestamp('end_time').notNull(),
  place: text('place'),
  track: text('track'),
  isKeyBlock: boolean('is_key_block').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Reflection Questions
export const reflectionQuestions = pgTable('reflection_questions', {
  id: serial('id').primaryKey(),
  text: text('text').notNull(),
  type: text('type').notNull(),
  track: text('track'),
  publishTime: timestamp('publish_time').notNull(),
  points: integer('points').default(10).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Reflection Answers
export const reflectionAnswers = pgTable('reflection_answers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  questionId: integer('question_id').references(() => reflectionQuestions.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Tasks
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  points: integer('points').default(20).notNull(),
  deadline: timestamp('deadline'),
  track: text('track'),
  allowMultiple: boolean('allow_multiple').default(false).notNull(),
  autoApprove: boolean('auto_approve').default(false).notNull(),
  isRandomDistribution: boolean('is_random_distribution').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Task Submissions
export const taskSubmissions = pgTable('task_submissions', {
  id: serial('id').primaryKey(),
  taskId: integer('task_id').references(() => tasks.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text'),
  photos: text('photos').array(),
  status: text('status').default('pending').notNull(),
  adminComment: text('admin_comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. Exchange Questions
export const exchangeQuestions = pgTable('exchange_questions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  text: text('text').notNull(),
  scope: text('scope').default('all').notNull(),
  status: text('status').default('pending').notNull(),
  publishTime: timestamp('publish_time'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Exchange Answers
export const exchangeAnswers = pgTable('exchange_answers', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').references(() => exchangeQuestions.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Exchange Reactions
export const exchangeReactions = pgTable('exchange_reactions', {
  id: serial('id').primaryKey(),
  answerId: integer('answer_id').references(() => exchangeAnswers.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  reactionType: text('reaction_type').default('like').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. State Checkins
export const stateCheckins = pgTable('state_checkins', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  emotion: text('emotion').notNull(),
  energyLevel: integer('energy_level').notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. NFO Day Reflections
export const nfoDayReflections = pgTable('nfo_day_reflections', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  date: date('date').notNull(),
  answerText: text('answer_text').notNull(),
  factors: text('factors').array().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Trainer Self Diagnostics
export const trainerSelfDiagnostics = pgTable('trainer_self_diagnostics', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  blockId: integer('block_id').notNull(),
  questionId: integer('question_id').notNull(),
  score: integer('score').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 13. Points History
export const pointsHistory = pgTable('points_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  points: integer('points').notNull(),
  source: text('source').notNull(),
  sourceId: integer('source_id'),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. Broadcasts
export const broadcasts = pgTable('broadcasts', {
  id: serial('id').primaryKey(),
  text: text('text').notNull(),
  image: text('image'),
  targetType: text('target_type').notNull(),
  targetTracks: text('target_tracks').array(),
  targetUserId: integer('target_user_id').references(() => users.id, { onDelete: 'cascade' }),
  scheduledAt: timestamp('scheduled_at'),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. Feedback Messages
export const feedbackMessages = pgTable('feedback_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  text: text('text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. System Settings
export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Relations ---

export const usersRelations = relations(users, ({ many }) => ({
  reflectionAnswers: many(reflectionAnswers),
  taskSubmissions: many(taskSubmissions),
  exchangeQuestions: many(exchangeQuestions),
  exchangeAnswers: many(exchangeAnswers),
  exchangeReactions: many(exchangeReactions),
  stateCheckins: many(stateCheckins),
  nfoDayReflections: many(nfoDayReflections),
  trainerSelfDiagnostics: many(trainerSelfDiagnostics),
  pointsHistory: many(pointsHistory),
  feedbackMessages: many(feedbackMessages),
}));

export const reflectionQuestionsRelations = relations(reflectionQuestions, ({ many }) => ({
  answers: many(reflectionAnswers),
}));

export const reflectionAnswersRelations = relations(reflectionAnswers, ({ one }) => ({
  user: one(users, {
    fields: [reflectionAnswers.userId],
    references: [users.id],
  }),
  question: one(reflectionQuestions, {
    fields: [reflectionAnswers.questionId],
    references: [reflectionQuestions.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ many }) => ({
  submissions: many(taskSubmissions),
}));

export const taskSubmissionsRelations = relations(taskSubmissions, ({ one }) => ({
  task: one(tasks, {
    fields: [taskSubmissions.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskSubmissions.userId],
    references: [users.id],
  }),
}));

export const exchangeQuestionsRelations = relations(exchangeQuestions, ({ one, many }) => ({
  user: one(users, {
    fields: [exchangeQuestions.userId],
    references: [users.id],
  }),
  answers: many(exchangeAnswers),
}));

export const exchangeAnswersRelations = relations(exchangeAnswers, ({ one, many }) => ({
  question: one(exchangeQuestions, {
    fields: [exchangeAnswers.questionId],
    references: [exchangeQuestions.id],
  }),
  user: one(users, {
    fields: [exchangeAnswers.userId],
    references: [users.id],
  }),
  reactions: many(exchangeReactions),
}));

export const exchangeReactionsRelations = relations(exchangeReactions, ({ one }) => ({
  answer: one(exchangeAnswers, {
    fields: [exchangeReactions.answerId],
    references: [exchangeAnswers.id],
  }),
  user: one(users, {
    fields: [exchangeReactions.userId],
    references: [users.id],
  }),
}));

export const stateCheckinsRelations = relations(stateCheckins, ({ one }) => ({
  user: one(users, {
    fields: [stateCheckins.userId],
    references: [users.id],
  }),
}));

export const nfoDayReflectionsRelations = relations(nfoDayReflections, ({ one }) => ({
  user: one(users, {
    fields: [nfoDayReflections.userId],
    references: [users.id],
  }),
}));

export const trainerSelfDiagnosticsRelations = relations(trainerSelfDiagnostics, ({ one }) => ({
  user: one(users, {
    fields: [trainerSelfDiagnostics.userId],
    references: [users.id],
  }),
}));

export const pointsHistoryRelations = relations(pointsHistory, ({ one }) => ({
  user: one(users, {
    fields: [pointsHistory.userId],
    references: [users.id],
  }),
}));

export const feedbackMessagesRelations = relations(feedbackMessages, ({ one }) => ({
  user: one(users, {
    fields: [feedbackMessages.userId],
    references: [users.id],
  }),
}));
```
