import { pgTable, serial, text, integer, boolean, timestamp, date, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ──────────────────────────────────────────────────────
// 1. Users (Пользователи)
// ──────────────────────────────────────────────────────
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  vkId: text('vk_id').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name'),
  role: text('role').default('participant').notNull(), // participant | admin
  track: text('track'), // один из 5 треков
  points: integer('points').default(0).notNull(),
  reflectionLevel: integer('reflection_level').default(1).notNull(), // 1–5
  reflectionPoints: integer('reflection_points').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 2. Events / Schedule (Расписание)
// ──────────────────────────────────────────────────────
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  startTime: timestamp('start_time').notNull(),
  endTime: timestamp('end_time').notNull(),
  place: text('place'), // аудитория / корпус
  track: text('track'), // null / 'all' = общее; конкретный трек = для этого трека
  isKeyBlock: boolean('is_key_block').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 3. Reflection Questions (Вопросы рефлексии)
// ──────────────────────────────────────────────────────
export const reflectionQuestions = pgTable('reflection_questions', {
  id: serial('id').primaryKey(),
  text: text('text').notNull(),
  type: text('type').notNull(), // entrance | day | after_block | final
  track: text('track'), // null / 'all' = всем; конкретный трек = только треку
  publishTime: timestamp('publish_time').notNull(),
  points: integer('points').default(10).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 4. Reflection Answers (Ответы на рефлексию)
// ──────────────────────────────────────────────────────
export const reflectionAnswers = pgTable('reflection_answers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  questionId: integer('question_id').references(() => reflectionQuestions.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 5. Tasks (Задания)
// ──────────────────────────────────────────────────────
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  points: integer('points').default(20).notNull(),
  deadline: timestamp('deadline'),
  track: text('track'), // null / 'all' = всем; конкретный трек = только треку
  allowMultiple: boolean('allow_multiple').default(false).notNull(),
  autoApprove: boolean('auto_approve').default(false).notNull(),
  isRandomDistribution: boolean('is_random_distribution').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 6. Task Submissions (Выполнения заданий)
// ──────────────────────────────────────────────────────
export const taskSubmissions = pgTable('task_submissions', {
  id: serial('id').primaryKey(),
  taskId: integer('task_id').references(() => tasks.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text'),
  photos: text('photos').array(), // массив URL/base64 фото
  status: text('status').default('pending').notNull(), // pending | approved | rejected
  adminComment: text('admin_comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 7. Exchange Questions (Обмен опытом — вопросы)
// ──────────────────────────────────────────────────────
export const exchangeQuestions = pgTable('exchange_questions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  text: text('text').notNull(),
  scope: text('scope').default('all').notNull(), // all | track
  status: text('status').default('pending').notNull(), // pending | approved | rejected
  publishTime: timestamp('publish_time'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 8. Exchange Answers (Обмен опытом — ответы)
// ──────────────────────────────────────────────────────
export const exchangeAnswers = pgTable('exchange_answers', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').references(() => exchangeQuestions.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  answerText: text('answer_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 8b. Exchange Assignments (Входящие вопросы для участников)
// ──────────────────────────────────────────────────────
export const exchangeAssignments = pgTable('exchange_assignments', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').references(() => exchangeQuestions.id, { onDelete: 'cascade' }).notNull(),
  assignedUserId: integer('assigned_user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  status: text('status').default('pending').notNull(), // pending | skipped | answered
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 9. Exchange Reactions (Реакции на ответы)
// ──────────────────────────────────────────────────────
export const exchangeReactions = pgTable('exchange_reactions', {
  id: serial('id').primaryKey(),
  answerId: integer('answer_id').references(() => exchangeAnswers.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  reactionType: text('reaction_type').default('like').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 10. State Checkins (Чекины состояний)
// ──────────────────────────────────────────────────────
export const stateCheckins = pgTable('state_checkins', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  emotion: text('emotion').notNull(),
  energyLevel: integer('energy_level').notNull(), // 0–10
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 11. NFO Day Reflections (Вопрос дня)
// ──────────────────────────────────────────────────────
export const nfoDayReflections = pgTable('nfo_day_reflections', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  date: date('date').notNull(),
  answerText: text('answer_text').notNull(),
  factors: text('factors').array().notNull(), // до 3 вариантов из 15
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 12. Trainer Self Diagnostics (Самодиагностика тренера)
// ──────────────────────────────────────────────────────
export const trainerSelfDiagnostics = pgTable('trainer_self_diagnostics', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  blockId: integer('block_id').notNull(), // 1–9
  questionId: integer('question_id').notNull(),
  score: integer('score').notNull(), // 1–5
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 13. Points History (История начисления баллов)
// ──────────────────────────────────────────────────────
export const pointsHistory = pgTable('points_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  points: integer('points').notNull(),
  source: text('source').notNull(), // reflection_question | task | exchange_answer | checkin | self_diagnostic | manual
  sourceId: integer('source_id'), // ID связанной сущности
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 14. Broadcasts (Рассылки)
// ──────────────────────────────────────────────────────
export const broadcasts = pgTable('broadcasts', {
  id: serial('id').primaryKey(),
  text: text('text').notNull(),
  image: text('image'), // путь к изображению
  targetType: text('target_type').notNull(), // all | track | user
  targetTracks: text('target_tracks').array(), // массив треков
  targetUserId: integer('target_user_id').references(() => users.id, { onDelete: 'cascade' }),
  scheduledAt: timestamp('scheduled_at'), // для отложенной отправки
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 15. Feedback Messages (Сообщения организаторам)
// ──────────────────────────────────────────────────────
export const feedbackMessages = pgTable('feedback_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  text: text('text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ──────────────────────────────────────────────────────
// 16. System Settings (Настройки системы)
// ──────────────────────────────────────────────────────
export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ══════════════════════════════════════════════════════
// RELATIONS (Связи)
// ══════════════════════════════════════════════════════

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
  assignments: many(exchangeAssignments),
}));

export const exchangeAssignmentsRelations = relations(exchangeAssignments, ({ one }) => ({
  question: one(exchangeQuestions, {
    fields: [exchangeAssignments.questionId],
    references: [exchangeQuestions.id],
  }),
  assignedUser: one(users, {
    fields: [exchangeAssignments.assignedUserId],
    references: [users.id],
  }),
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