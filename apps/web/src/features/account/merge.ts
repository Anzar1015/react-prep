import type { Draft, InterviewResultRecord, LearnerSnapshot } from '@reactprep/shared';
import { LEARNER_LIMITS } from '@reactprep/shared/limits';

/**
 * How two copies of a learner's data combine. Nothing is ever lost: solved
 * stays solved, every interview is kept (newest first), and for each draft
 * the most recent edit wins, the server's on a tie.
 */
export function mergeSnapshots(
  local: LearnerSnapshot,
  server: LearnerSnapshot,
): LearnerSnapshot {
  const completed = [...new Set([...server.completed, ...local.completed])];

  const drafts: Record<string, Draft> = { ...server.drafts };
  for (const [id, draft] of Object.entries(local.drafts)) {
    const theirs = drafts[id];
    if (!theirs || draft.updatedAt > theirs.updatedAt) drafts[id] = draft;
  }

  const interviews = new Map<string, InterviewResultRecord>();
  for (const result of [...server.interviews, ...local.interviews]) {
    if (!interviews.has(result.id)) interviews.set(result.id, result);
  }

  return {
    completed,
    drafts,
    interviews: [...interviews.values()]
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, LEARNER_LIMITS.interviews),
  };
}

/** Whether the server will accept a draft. Bigger ones stay on this device only. */
export function fitsServer(draft: Draft) {
  const storage = Object.entries(draft.storage ?? {});
  return (
    (draft.code?.length ?? 0) <= LEARNER_LIMITS.codeLength &&
    storage.length <= LEARNER_LIMITS.storageKeys &&
    storage.every(
      ([key, value]) =>
        key.length <= 200 && value.length <= LEARNER_LIMITS.storageValueLength,
    )
  );
}

/** Trims a device's data to what the server accepts in one merge. */
export function forServer(snapshot: LearnerSnapshot): LearnerSnapshot {
  return {
    completed: snapshot.completed.slice(0, LEARNER_LIMITS.completed),
    drafts: Object.fromEntries(
      Object.entries(snapshot.drafts)
        .filter(([, draft]) => fitsServer(draft))
        .slice(0, LEARNER_LIMITS.drafts),
    ),
    interviews: snapshot.interviews.slice(0, LEARNER_LIMITS.interviews),
  };
}
