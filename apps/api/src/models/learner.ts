import { model, Schema } from 'mongoose';

const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const;

const progressSchema = new Schema({
  userId: owner,
  exerciseId: { type: String, required: true },
  completedAt: { type: Date, required: true, default: () => new Date() },
});
progressSchema.index({ userId: 1, exerciseId: 1 }, { unique: true });

export const Progress = model('Progress', progressSchema);

const draftSchema = new Schema({
  userId: owner,
  exerciseId: { type: String, required: true },
  code: { type: String, default: null },
  /**
   * The exercise app's saved localStorage, as JSON. Its keys are the learner's
   * own and may hold characters MongoDB treats specially in field names.
   */
  storage: { type: String, default: null },
  updatedAt: { type: Date, required: true },
});
draftSchema.index({ userId: 1, exerciseId: 1 }, { unique: true });

export const Draft = model('Draft', draftSchema);

const nullableNumber = { type: Number, default: null } as const;

const interviewSchema = new Schema({
  userId: owner,
  resultId: { type: String, required: true },
  startedAt: { type: Number, required: true },
  finishedAt: { type: Number, required: true },
  budget: { type: Number, required: true },
  reason: { type: String, enum: ['finished', 'time-up'], required: true },
  bugs: [
    {
      _id: false,
      id: { type: String, required: true },
      bestPassed: nullableNumber,
      total: nullableNumber,
      solvedAfter: nullableNumber,
    },
  ],
});
interviewSchema.index({ userId: 1, resultId: 1 }, { unique: true });
interviewSchema.index({ userId: 1, startedAt: -1 });

export const Interview = model('Interview', interviewSchema);
