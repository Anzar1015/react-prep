import {
  codeReviewSchema,
  interviewAssessmentSchema,
  type CodeReview,
  type InterviewAssessment,
} from '@reactprep/shared';

// Models overshoot length limits now and then. Trimming beats asking again.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function clip(value: unknown, max: number) {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function lines(value: unknown, count: number, max: number) {
  if (!Array.isArray(value)) return value;
  return value
    .map((item) => clip(item, max))
    .filter((item) => item !== '')
    .slice(0, count);
}

export function readCodeReview(value: unknown): CodeReview | null {
  if (!isRecord(value)) return null;
  const suggestions = Array.isArray(value.suggestions)
    ? value.suggestions.slice(0, 4).map((item) => {
        if (!isRecord(item)) return item;
        const snippet = typeof item.snippet === 'string' ? item.snippet.trim() : '';
        return {
          title: clip(item.title, 120),
          detail: clip(item.detail, 600),
          ...(snippet && { snippet: snippet.slice(0, 600) }),
        };
      })
    : value.suggestions;
  const result = codeReviewSchema.safeParse({
    summary: clip(value.summary, 600),
    strengths: lines(value.strengths, 3, 300),
    suggestions,
  });
  return result.success ? result.data : null;
}

export function readAssessment(value: unknown): InterviewAssessment | null {
  if (!isRecord(value)) return null;
  const score = Number(value.score);
  const result = interviewAssessmentSchema.safeParse({
    score: Number.isFinite(score)
      ? Math.min(5, Math.max(1, Math.round(score)))
      : value.score,
    rootCause:
      typeof value.rootCause === 'string'
        ? value.rootCause.toLowerCase()
        : value.rootCause,
    summary: clip(value.summary, 600),
    strengths: lines(value.strengths, 3, 300),
    improvements: lines(value.improvements, 3, 300),
  });
  return result.success ? result.data : null;
}
