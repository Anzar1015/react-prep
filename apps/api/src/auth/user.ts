import type { PublicUser } from '@reactprep/shared';
import type { UserRecord } from '../models/user.ts';

/** What the browser may know about an account: never its password hash. */
export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    hasPassword: Boolean(user.passwordHash),
    google: Boolean(user.googleId),
    createdAt: user.createdAt.toISOString(),
  };
}
