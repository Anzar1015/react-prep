import { TUTOR_LIMITS } from '@reactprep/shared/limits';
import { describe, expect, it } from 'vitest';
import { testSession } from './testSession';
import { conversationFor, tutorContext, type ThreadMessage } from './tutorContext';

describe('tutorContext', () => {
  it('sends the lesson, the opened hints and the code', () => {
    expect(tutorContext(testSession())).toEqual({
      title: 'Stuck at zero',
      brief: 'Make the like button count.',
      hints: ['First hint.'],
      code: 'let likes = 0;',
      tests: null,
      console: [],
      error: null,
    });
  });

  it('sends test results only for the code as it is now', () => {
    const results = [{ name: 'counts', passed: false, message: 'Expected 1' }];
    const current = testSession({
      check: { status: 'done', results, code: 'let likes = 0;' },
    });
    expect(tutorContext(current).tests).toEqual(results);
    const stale = testSession({ check: { status: 'done', results, code: 'older code' } });
    expect(tutorContext(stale).tests).toBeNull();
  });

  it('trims everything to what the API accepts', () => {
    const context = tutorContext(
      testSession({
        code: 'x'.repeat(TUTOR_LIMITS.codeLength + 50),
        preview: {
          consoleEntries: Array.from({ length: 30 }, (_, i) => ({
            level: 'log',
            text: `line ${i}`,
          })),
          error: { kind: 'runtime', message: 'boom' },
        },
      }),
    );
    expect(context.code).toHaveLength(TUTOR_LIMITS.codeLength);
    expect(context.code.endsWith('…')).toBe(true);
    expect(context.console).toHaveLength(TUTOR_LIMITS.consoleLines);
    expect(context.console.at(-1)?.text).toBe('line 29');
    expect(context.error).toBe('runtime error: boom');
  });
});

describe('conversationFor', () => {
  const message = (
    id: number,
    role: ThreadMessage['role'],
    status?: ThreadMessage['status'],
  ) => ({
    id: `m${id}`,
    role,
    text: `${role} ${id}`,
    ...(status && { status }),
  });

  it('sends whole exchanges, leaving out failed answers', () => {
    const thread: ThreadMessage[] = [
      message(1, 'learner'),
      message(2, 'tutor'),
      message(3, 'learner'),
      message(4, 'tutor', 'error'),
      message(5, 'learner'),
      message(6, 'tutor', 'stopped'),
    ];
    expect(conversationFor(thread, 'next?')).toEqual([
      { role: 'learner', text: 'learner 1' },
      { role: 'tutor', text: 'tutor 2' },
      { role: 'learner', text: 'learner 5' },
      { role: 'tutor', text: 'tutor 6' },
      { role: 'learner', text: 'next?' },
    ]);
  });

  it('keeps the most recent exchanges within the limit', () => {
    const thread = Array.from({ length: 40 }, (_, i) =>
      message(i, i % 2 === 0 ? 'learner' : 'tutor'),
    );
    const sent = conversationFor(thread, 'next?');
    expect(sent.length).toBeLessThanOrEqual(TUTOR_LIMITS.messages);
    expect(sent[0]?.role).toBe('learner');
    expect(sent.at(-2)?.text).toBe('tutor 39');
  });
});
