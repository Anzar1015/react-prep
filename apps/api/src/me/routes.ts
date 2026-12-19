import {
  deleteAccountSchema,
  draftSchema,
  exerciseIdSchema,
  interviewResultSchema,
  learnerSnapshotSchema,
  updateProfileSchema,
  type AuthResponse,
} from '@reactprep/shared';
import { Router, type Request } from 'express';
import type { AuthConfig } from '../auth/config.ts';
import { endSession, requireUser } from '../auth/sessions.ts';
import { toPublicUser } from '../auth/user.ts';
import { HttpError } from '../http/errors.ts';
import { parseInput } from '../http/validate.ts';
import { Session } from '../models/session.ts';
import { User, type UserRecord } from '../models/user.ts';
import {
  addInterviews,
  deleteDraft,
  deleteLearnerData,
  getSnapshot,
  markComplete,
  mergeSnapshot,
  saveDraft,
} from './learnerData.ts';

const exerciseId = (req: Request) => parseInput(exerciseIdSchema, req.params.exerciseId);

/** The signed-in learner's account and saved work. Every route needs a session. */
export function meRouter(config: AuthConfig) {
  const router = Router();
  router.use((req, res, next) => {
    requireUser(req);
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.patch('/', async (req, res) => {
    const { name } = parseInput(updateProfileSchema, req.body);
    const user = await User.findByIdAndUpdate(
      requireUser(req)._id,
      { name },
      { returnDocument: 'after' },
    ).lean<UserRecord>();
    if (!user) throw new HttpError(401, 'unauthorized', 'Sign in to continue.');
    const body: AuthResponse = { user: toPublicUser(user) };
    res.json(body);
  });

  router.delete('/', async (req, res) => {
    const user = requireUser(req);
    const { email } = parseInput(deleteAccountSchema, req.body);
    if (email !== user.email) {
      throw new HttpError(400, 'bad_request', 'Type your account’s email to confirm.');
    }
    await deleteLearnerData(user._id);
    await Session.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    await endSession(req, res, config);
    res.status(204).end();
  });

  router.get('/data', async (req, res) => {
    res.json(await getSnapshot(requireUser(req)._id));
  });

  router.post('/data/merge', async (req, res) => {
    const local = parseInput(learnerSnapshotSchema, req.body);
    res.json(await mergeSnapshot(requireUser(req)._id, local));
  });

  router.put('/progress/:exerciseId', async (req, res) => {
    await markComplete(requireUser(req)._id, [exerciseId(req)]);
    res.status(204).end();
  });

  router.put('/drafts/:exerciseId', async (req, res) => {
    const draft = parseInput(draftSchema, req.body);
    await saveDraft(requireUser(req)._id, exerciseId(req), draft);
    res.status(204).end();
  });

  router.delete('/drafts/:exerciseId', async (req, res) => {
    await deleteDraft(requireUser(req)._id, exerciseId(req));
    res.status(204).end();
  });

  router.post('/interviews', async (req, res) => {
    const result = parseInput(interviewResultSchema, req.body);
    await addInterviews(requireUser(req)._id, [result]);
    res.status(204).end();
  });

  return router;
}
