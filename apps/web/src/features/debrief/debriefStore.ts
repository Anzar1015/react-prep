import type {
  AiResult,
  DebriefRequest,
  InterviewAssessment,
  InterviewerMessage,
} from '@reactprep/shared';
import { COACH_LIMITS } from '@reactprep/shared/limits';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loadQuota, setRemaining } from '@/features/ai/aiStore';
import { streamAnswer } from '@/features/ai/stream';
import { useInterviewHistory } from '@/features/interview/interviewStore';
import { api, ApiError } from '@/lib/api';

/** The interviewer's first question needs no model, so it costs nothing. */
export const OPENING_QUESTION =
  'Walk me through your fix. What was causing the bug, and why does your change solve it?';

export interface Debrief {
  /** The code that first passed every test. */
  code: string;
  solvedAfter: number;
  messages: InterviewerMessage[];
  assessment?: InterviewAssessment;
}

type ByResult = Record<string, Record<string, Debrief>>;

interface DebriefState {
  /** Debriefs by interview result, then by bug. Kept on this device. */
  results: ByResult;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function readDebrief(value: unknown): value is Debrief {
  return (
    isRecord(value) &&
    typeof value.code === 'string' &&
    typeof value.solvedAfter === 'number' &&
    Array.isArray(value.messages) &&
    value.messages.every(
      (message) =>
        isRecord(message) &&
        (message.role === 'interviewer' || message.role === 'candidate') &&
        typeof message.text === 'string',
    )
  );
}

function readResults(value: unknown): ByResult {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([resultId, bugs]) =>
      isRecord(bugs)
        ? [
            [
              resultId,
              Object.fromEntries(Object.entries(bugs).filter(([, d]) => readDebrief(d))),
            ],
          ]
        : [],
    ),
  ) as ByResult;
}

export const useDebriefStore = create<DebriefState>()(
  persist(() => ({ results: {} as ByResult }), {
    name: 'reactprep:debriefs',
    version: 1,
    merge: (saved, current) => ({
      ...current,
      results: isRecord(saved) ? readResults(saved.results) : {},
    }),
  }),
);

/** Keeps the fixes from a finished interview, ready to discuss. */
export function saveFixes(
  resultId: string,
  fixes: { id: string; code: string; solvedAfter: number }[],
) {
  if (fixes.length === 0) return;
  useDebriefStore.setState(({ results }) => ({
    results: {
      ...results,
      [resultId]: Object.fromEntries(
        fixes.map(({ id, code, solvedAfter }) => [
          id,
          { code, solvedAfter, messages: [] },
        ]),
      ),
    },
  }));
}

// Debriefs go with their interview: when it leaves the history (the oldest
// make room, or signing out clears the device), so does its code.
useInterviewHistory.subscribe(({ results: history }) => {
  const kept = new Set(history.map((result) => result.id));
  const { results } = useDebriefStore.getState();
  if (Object.keys(results).some((id) => !kept.has(id))) {
    useDebriefStore.setState({
      results: Object.fromEntries(Object.entries(results).filter(([id]) => kept.has(id))),
    });
  }
});

function update(resultId: string, bugId: string, change: (debrief: Debrief) => Debrief) {
  useDebriefStore.setState(({ results }) => {
    const debrief = results[resultId]?.[bugId];
    if (!debrief) return {};
    return {
      results: {
        ...results,
        [resultId]: { ...results[resultId], [bugId]: change(debrief) },
      },
    };
  });
}

/** What's happening right now in the open debrief. Not saved. */
interface DebriefActivity {
  pending: 'reply' | 'assess' | null;
  /** The interviewer's question as it streams in. */
  streaming: string;
  error: string | null;
}

export const useDebriefActivity = create<DebriefActivity>()(() => ({
  pending: null,
  streaming: '',
  error: null,
}));

let inFlight: AbortController | null = null;

export type DebriefCase = DebriefRequest['context'] & { exerciseId: string };

const answers = (messages: InterviewerMessage[]) =>
  messages.filter((message) => message.role === 'candidate').length;

/** Whether the candidate has given every answer the debrief allows. */
export const isLastAnswer = (messages: InterviewerMessage[]) =>
  answers(messages) >= COACH_LIMITS.debriefAnswers;

const requestFor = (
  debriefCase: DebriefCase,
  messages: InterviewerMessage[],
): DebriefRequest => {
  const { exerciseId, ...context } = debriefCase;
  return { exerciseId, context, messages };
};

async function askInterviewer(resultId: string, bugId: string, debriefCase: DebriefCase) {
  const debrief = useDebriefStore.getState().results[resultId]?.[bugId];
  if (!debrief || useDebriefActivity.getState().pending) return;
  const controller = new AbortController();
  inFlight = controller;
  useDebriefActivity.setState({ pending: 'reply', streaming: '', error: null });
  try {
    const { remaining } = await streamAnswer(
      '/api/ai/debrief/reply',
      requestFor(debriefCase, debrief.messages),
      {
        signal: controller.signal,
        onText: (text) => {
          useDebriefActivity.setState(({ streaming }) => ({
            streaming: streaming + text,
          }));
        },
      },
    );
    const question = useDebriefActivity.getState().streaming.trim();
    update(resultId, bugId, (d) => ({
      ...d,
      messages: [...d.messages, { role: 'interviewer', text: question }],
    }));
    setRemaining(remaining);
    useDebriefActivity.setState({ pending: null, streaming: '' });
  } catch (error) {
    if (controller.signal.aborted) {
      useDebriefActivity.setState({ pending: null, streaming: '' });
      return;
    }
    useDebriefActivity.setState({
      pending: null,
      streaming: '',
      error: error instanceof ApiError ? error.message : 'Something went wrong.',
    });
    void loadQuota();
  } finally {
    if (inFlight === controller) inFlight = null;
  }
}

/** Asks for the verdict, on the answers given so far. */
export async function assess(resultId: string, bugId: string, debriefCase: DebriefCase) {
  const debrief = useDebriefStore.getState().results[resultId]?.[bugId];
  if (
    !debrief ||
    answers(debrief.messages) === 0 ||
    useDebriefActivity.getState().pending
  ) {
    return;
  }
  // A follow-up the candidate chose not to answer isn't part of the record.
  const messages =
    debrief.messages.at(-1)?.role === 'interviewer'
      ? debrief.messages.slice(0, -1)
      : debrief.messages;
  useDebriefActivity.setState({ pending: 'assess', streaming: '', error: null });
  try {
    const { result, remaining } = await api<AiResult<InterviewAssessment>>(
      'POST',
      '/api/ai/debrief/assess',
      requestFor(debriefCase, messages),
    );
    update(resultId, bugId, (d) => ({ ...d, messages, assessment: result }));
    setRemaining(remaining);
    useDebriefActivity.setState({ pending: null });
  } catch (error) {
    useDebriefActivity.setState({
      pending: null,
      error: error instanceof ApiError ? error.message : 'Something went wrong.',
    });
    void loadQuota();
  }
}

/** Starts the debrief with the opening question. */
export function begin(resultId: string, bugId: string) {
  update(resultId, bugId, (d) =>
    d.messages.length > 0
      ? d
      : { ...d, messages: [{ role: 'interviewer', text: OPENING_QUESTION }] },
  );
}

/** Records an answer, then gets the next question, or the verdict after the last answer. */
export async function answer(
  resultId: string,
  bugId: string,
  text: string,
  debriefCase: DebriefCase,
) {
  const answerText = text.trim();
  const debrief = useDebriefStore.getState().results[resultId]?.[bugId];
  if (!answerText || !debrief || debrief.messages.at(-1)?.role !== 'interviewer') return;
  if (useDebriefActivity.getState().pending) return;
  const messages: InterviewerMessage[] = [
    ...debrief.messages,
    { role: 'candidate', text: answerText.slice(0, COACH_LIMITS.messageLength) },
  ];
  update(resultId, bugId, (d) => ({ ...d, messages }));
  await (isLastAnswer(messages)
    ? assess(resultId, bugId, debriefCase)
    : askInterviewer(resultId, bugId, debriefCase));
}

/** After a failure: asks again for whatever was missing. */
export function retry(resultId: string, bugId: string, debriefCase: DebriefCase) {
  const debrief = useDebriefStore.getState().results[resultId]?.[bugId];
  if (!debrief || debrief.messages.at(-1)?.role !== 'candidate') return;
  return isLastAnswer(debrief.messages)
    ? assess(resultId, bugId, debriefCase)
    : askInterviewer(resultId, bugId, debriefCase);
}

/** Clears the conversation and verdict, to discuss the fix again. */
export function restart(resultId: string, bugId: string) {
  update(resultId, bugId, ({ assessment: _, ...d }) => ({
    ...d,
    messages: [{ role: 'interviewer', text: OPENING_QUESTION }],
  }));
  useDebriefActivity.setState({ error: null });
}

/** Stops the question that's arriving, when the dialog closes. */
export function stopDebrief() {
  inFlight?.abort();
}
