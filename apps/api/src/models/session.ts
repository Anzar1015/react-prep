import { model, Schema, type Types } from 'mongoose';

const sessionSchema = new Schema(
  {
    /** SHA-256 of the cookie's token: a leaked database can't be used to sign in. */
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expiresAt: { type: Date, required: true },
    userAgent: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// MongoDB deletes sessions once they expire.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export interface SessionRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  expiresAt: Date;
}

export const Session = model('Session', sessionSchema);
