import type { z } from 'zod';
import { HttpError } from './errors.ts';

/**
 * Checks untrusted input against a schema and returns it typed, or throws a
 * 400 listing every problem. Express 5 passes the thrown error to the error
 * handler, also from async handlers.
 *
 *   const input = parseInput(createNoteSchema, req.body);
 */
export function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.infer<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new HttpError(
    400,
    'validation_failed',
    'The request is not valid.',
    result.error.issues.map((issue) => ({
      path: issue.path.map(String).join('.') || '(root)',
      message: issue.message,
    })),
  );
}
