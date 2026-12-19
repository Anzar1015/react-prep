import {
  LEARNER_LIMITS,
  type Draft as DraftInput,
  type InterviewResultRecord,
  type LearnerSnapshot,
} from '@reactprep/shared';
import type { Types } from 'mongoose';
import { isDuplicateKey } from '../db/mongo.ts';
import { Draft, Interview, Progress } from '../models/learner.ts';

type UserId = Types.ObjectId;

export async function getSnapshot(userId: UserId): Promise<LearnerSnapshot> {
  const [progress, drafts, interviews] = await Promise.all([
    Progress.find({ userId })
      .sort({ completedAt: 1 })
      .limit(LEARNER_LIMITS.completed)
      .lean(),
    Draft.find({ userId }).limit(LEARNER_LIMITS.drafts).lean(),
    Interview.find({ userId })
      .sort({ startedAt: -1 })
      .limit(LEARNER_LIMITS.interviews)
      .lean(),
  ]);
  return {
    completed: progress.map(({ exerciseId }) => exerciseId),
    drafts: Object.fromEntries(
      drafts.map((draft) => [
        draft.exerciseId,
        {
          code: draft.code ?? null,
          storage: draft.storage
            ? (JSON.parse(draft.storage) as Record<string, string>)
            : null,
          updatedAt: draft.updatedAt.getTime(),
        },
      ]),
    ),
    interviews: interviews.map((result) => ({
      id: result.resultId,
      startedAt: result.startedAt,
      finishedAt: result.finishedAt,
      budget: result.budget,
      reason: result.reason,
      bugs: result.bugs.map((bug) => ({
        id: bug.id,
        bestPassed: bug.bestPassed ?? null,
        total: bug.total ?? null,
        solvedAfter: bug.solvedAfter ?? null,
      })),
    })),
  };
}

/** Solving an exercise again keeps the date it was first solved. */
export async function markComplete(userId: UserId, exerciseIds: string[]) {
  if (exerciseIds.length === 0) return;
  await Progress.bulkWrite(
    exerciseIds.map((exerciseId) => ({
      updateOne: {
        filter: { userId, exerciseId },
        update: { $setOnInsert: { completedAt: new Date() } },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}

/**
 * Saves a draft unless the server already has a newer one: the last edit wins,
 * across devices. A clock running ahead can't claim the future.
 */
export async function saveDraft(userId: UserId, exerciseId: string, draft: DraftInput) {
  if (draft.code === null && draft.storage === null) {
    await Draft.deleteOne({ userId, exerciseId });
    return;
  }
  const updatedAt = new Date(Math.min(draft.updatedAt, Date.now()));
  try {
    await Draft.updateOne(
      { userId, exerciseId, updatedAt: { $lt: updatedAt } },
      {
        $set: {
          code: draft.code,
          storage: draft.storage && JSON.stringify(draft.storage),
          updatedAt,
        },
      },
      { upsert: true },
    );
  } catch (error) {
    // A newer draft exists, so the filter missed and the insert collided: keep it.
    if (!isDuplicateKey(error)) throw error;
  }
}

export async function deleteDraft(userId: UserId, exerciseId: string) {
  await Draft.deleteOne({ userId, exerciseId });
}

export async function addInterviews(userId: UserId, results: InterviewResultRecord[]) {
  if (results.length === 0) return;
  await Interview.bulkWrite(
    results.map(({ id, ...result }) => ({
      updateOne: {
        filter: { userId, resultId: id },
        update: { $setOnInsert: result },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}

/** Combines what a device kept with what the account has, and returns the result. */
export async function mergeSnapshot(userId: UserId, local: LearnerSnapshot) {
  await Promise.all([
    markComplete(userId, local.completed),
    addInterviews(userId, local.interviews),
    ...Object.entries(local.drafts).map(([exerciseId, draft]) =>
      saveDraft(userId, exerciseId, draft),
    ),
  ]);
  return getSnapshot(userId);
}

export async function deleteLearnerData(userId: UserId) {
  await Promise.all([
    Progress.deleteMany({ userId }),
    Draft.deleteMany({ userId }),
    Interview.deleteMany({ userId }),
  ]);
}
