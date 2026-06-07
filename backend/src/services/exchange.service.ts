import { db } from '../db/db.js';
import { exchangeQuestions, exchangeAssignments, users } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

export async function assignQuestionToUser(questionId: number, excludeUserIds: number[] = []) {
  const question = await db.query.exchangeQuestions.findFirst({
    where: eq(exchangeQuestions.id, questionId),
    with: { user: { columns: { id: true, track: true } } },
  });
  if (!question || question.status !== 'approved') return null;

  const authorId = question.userId;
  const allUsers = await db.query.users.findMany({
    columns: { id: true, track: true },
  });

  const eligible = allUsers.filter((u) => {
    if (u.id === authorId) return false;
    if (excludeUserIds.includes(u.id)) return false;
    if (question.scope === 'track' && question.user?.track && u.track !== question.user.track) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  const [assignment] = await db.insert(exchangeAssignments).values({
    questionId,
    assignedUserId: pick.id,
    status: 'pending',
  }).returning();

  return assignment;
}

export async function getIncomingQuestionForUser(userId: number) {
  const assignment = await db.query.exchangeAssignments.findFirst({
    where: and(
      eq(exchangeAssignments.assignedUserId, userId),
      eq(exchangeAssignments.status, 'pending'),
    ),
    orderBy: (a, { desc }) => [desc(a.createdAt)],
    with: {
      question: {
        with: {
          user: { columns: { id: true, firstName: true, lastName: true, track: true } },
        },
      },
    },
  });

  if (!assignment?.question) return null;

  return {
    assignmentId: assignment.id,
    questionId: assignment.questionId,
    text: assignment.question.text,
    scope: assignment.question.scope,
    author: assignment.question.user,
    createdAt: assignment.question.createdAt,
  };
}

export async function skipIncomingAssignment(assignmentId: number, userId: number) {
  const assignment = await db.query.exchangeAssignments.findFirst({
    where: and(
      eq(exchangeAssignments.id, assignmentId),
      eq(exchangeAssignments.assignedUserId, userId),
      eq(exchangeAssignments.status, 'pending'),
    ),
  });
  if (!assignment) return null;

  await db.update(exchangeAssignments)
    .set({ status: 'skipped' })
    .where(eq(exchangeAssignments.id, assignmentId));

  const skippedIds = await db.query.exchangeAssignments.findMany({
    where: eq(exchangeAssignments.questionId, assignment.questionId),
    columns: { assignedUserId: true },
  });

  return assignQuestionToUser(
    assignment.questionId,
    skippedIds.map((s) => s.assignedUserId),
  );
}

export async function markAssignmentAnswered(questionId: number, userId: number) {
  await db.update(exchangeAssignments)
    .set({ status: 'answered' })
    .where(and(
      eq(exchangeAssignments.questionId, questionId),
      eq(exchangeAssignments.assignedUserId, userId),
      eq(exchangeAssignments.status, 'pending'),
    ));
}
