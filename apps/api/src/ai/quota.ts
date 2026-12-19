import { isDuplicateKey } from '../db/mongo.ts';
import { AiUsage } from '../models/aiUsage.ts';

const DAY = 86_400_000;
const GLOBAL = 'global';

export const utcDay = (now: Date) => now.toISOString().slice(0, 10);
const userKey = (userId: string) => `user:${userId}`;

export interface DailyLimits {
  perUser: number;
  global: number;
}

/**
 * Counts one more question unless the limit is reached, in a single atomic
 * update, so two questions at once can't both slip past the last place.
 */
async function take(key: string, day: string, limit: number, now: Date) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const usage = await AiUsage.findOneAndUpdate(
        { key, day, count: { $lt: limit } },
        {
          $inc: { count: 1 },
          $setOnInsert: { expiresAt: new Date(now.getTime() + 2 * DAY) },
        },
        { upsert: true, returnDocument: 'after' },
      ).lean();
      return usage?.count ?? null;
    } catch (error) {
      // The day's record exists and is full, so the upsert tried to make
      // another. Or two first questions raced to create it: try once more.
      if (!isDuplicateKey(error)) throw error;
    }
  }
  return null;
}

async function giveBack(key: string, day: string) {
  await AiUsage.updateOne({ key, day, count: { $gt: 0 } }, { $inc: { count: -1 } });
}

export type Reservation =
  { ok: true; day: string; remaining: number } | { ok: false; limit: 'user' | 'global' };

/** Takes one of today's questions for this learner, if both they and the server have one left. */
export async function reserveQuestion(
  userId: string,
  limits: DailyLimits,
  now = new Date(),
): Promise<Reservation> {
  const day = utcDay(now);
  const used = await take(userKey(userId), day, limits.perUser, now);
  if (used === null) return { ok: false, limit: 'user' };
  if ((await take(GLOBAL, day, limits.global, now)) === null) {
    await giveBack(userKey(userId), day);
    return { ok: false, limit: 'global' };
  }
  return { ok: true, day, remaining: limits.perUser - used };
}

/** For questions that went unanswered through no fault of the learner. */
export async function refundQuestion(userId: string, day: string) {
  await Promise.all([giveBack(userKey(userId), day), giveBack(GLOBAL, day)]);
}

export async function questionsLeft(
  userId: string,
  limits: DailyLimits,
  now = new Date(),
) {
  const usage = await AiUsage.findOne({ key: userKey(userId), day: utcDay(now) }).lean();
  return Math.max(0, limits.perUser - (usage?.count ?? 0));
}
