/** Each tone maps to one area of the product. See styles/tokens.css. */
export type Tone = 'learn' | 'interview' | 'project' | 'success' | 'neutral';

/** Tinted background with matching text, for badges and markers. */
export const softTone: Record<Tone, string> = {
  learn: 'bg-learn/12 text-learn',
  interview: 'bg-interview/12 text-interview',
  project: 'bg-project/12 text-project',
  success: 'bg-success/12 text-success',
  neutral: 'bg-raised text-muted',
};

/** Solid fill, for progress bars and dots. */
export const solidTone: Record<Tone, string> = {
  learn: 'bg-learn',
  interview: 'bg-interview',
  project: 'bg-project',
  success: 'bg-success',
  neutral: 'bg-faint',
};

/** Accent text colour alone. */
export const textTone: Record<Tone, string> = {
  learn: 'text-learn',
  interview: 'text-interview',
  project: 'text-project',
  success: 'text-success',
  neutral: 'text-muted',
};
