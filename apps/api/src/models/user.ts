import { model, Schema, type InferSchemaType, type Types } from 'mongoose';

const userSchema = new Schema(
  {
    /** Trimmed and lower-cased, so each address has one account. */
    email: { type: String, required: true, unique: true },
    name: { type: String, default: '' },
    /** Absent for accounts that only sign in with Google. */
    passwordHash: { type: String },
    /** Google's stable id for the account (the `sub` claim). */
    googleId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

export type UserRecord = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };

export const User = model('User', userSchema);
