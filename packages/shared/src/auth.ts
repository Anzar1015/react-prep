import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const NAME_MAX_LENGTH = 60;

export const emailSchema = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .max(254, 'Use an email address under 254 characters.')
  .pipe(z.email('Enter a valid email address.'));

export const passwordSchema = z
  .string({ error: 'Enter a password.' })
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`);

export const nameSchema = z
  .string()
  .trim()
  .max(NAME_MAX_LENGTH, `Use at most ${NAME_MAX_LENGTH} characters.`);

export const registerInputSchema = z
  .object({
    name: nameSchema.default(''),
    email: emailSchema,
    password: passwordSchema,
  })
  .refine(({ email, password }) => password.trim().toLowerCase() !== email, {
    path: ['password'],
    message: 'Don’t use your email address as your password.',
  });

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Enter your password.' })
    .min(1, 'Enter your password.')
    .max(PASSWORD_MAX_LENGTH, 'Email or password is incorrect.'),
});

export const updateProfileSchema = z.object({ name: nameSchema });

/** Deleting an account asks for its email again, so it can't happen by accident. */
export const deleteAccountSchema = z.object({ email: emailSchema });

export const publicUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  /** Whether the account can sign in with a password. */
  hasPassword: z.boolean(),
  /** Whether the account can sign in with Google. */
  google: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const sessionResponseSchema = z.object({
  user: publicUserSchema.nullable(),
  /**
   * What this server offers beyond email and password: Google sign-in, and
   * the AI tutor (for signed-in learners).
   */
  providers: z.object({ google: z.boolean(), ai: z.boolean() }),
});

export const authResponseSchema = z.object({ user: publicUserSchema });

/** Why a Google sign-in sent the browser back to the sign-in page. */
export const signInErrorCodes = [
  'google_unavailable',
  'google_cancelled',
  'google_failed',
  'account_exists',
] as const;

export type RegisterInput = z.input<typeof registerInputSchema>;
export type LoginInput = z.input<typeof loginInputSchema>;
export type PublicUser = z.infer<typeof publicUserSchema>;
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
export type SignInErrorCode = (typeof signInErrorCodes)[number];
