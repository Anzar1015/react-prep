import { model, Schema } from 'mongoose';

/** How many tutor questions were asked on one day, by one learner or by everyone. */
const aiUsageSchema = new Schema({
  /** `user:<id>`, or `global` for everyone together. */
  key: { type: String, required: true },
  /** The UTC date, as YYYY-MM-DD. */
  day: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
});

aiUsageSchema.index({ key: 1, day: 1 }, { unique: true });
// Yesterday's counts are no use once today's limits apply.
aiUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AiUsage = model('AiUsage', aiUsageSchema);
