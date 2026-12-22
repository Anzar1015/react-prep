import {
  Eye,
  Gauge,
  Lightbulb,
  MessagesSquare,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { softTone, textTone, type Tone } from '@/components/ui/tone';
import { useSessionStore } from '@/features/account/session';
import { cn } from '@/lib/cn';
import { StartButton } from './StartButton';

interface Feature {
  icon: LucideIcon;
  tone: Tone;
  where: string;
  title: string;
  description: string;
  sample: ReactNode;
}

const features: Feature[] = [
  {
    icon: Lightbulb,
    tone: 'learn',
    where: 'In every exercise',
    title: 'Ask the tutor',
    description:
      'Stuck on a failing test? Ask why. It reads the lesson, your code and the results, points at the line that matters and asks the question that gets you moving.',
    sample: '“Which hook remembers a value between renders?”',
  },
  {
    icon: ScanSearch,
    tone: 'project',
    where: 'Once the tests pass',
    title: 'Get a code review',
    description:
      'Working isn’t the same as good. A senior-engineer review covers naming, simpler React, and the edge cases the tests don’t check.',
    sample: (
      <>
        <span className="font-semibold text-ink">1. Name the derived label.</span> Pull
        the ternary into a <code className="font-mono text-[0.9em]">label</code> variable.
      </>
    ),
  },
  {
    icon: MessagesSquare,
    tone: 'interview',
    where: 'After a mock interview',
    title: 'Explain your fix',
    description:
      'Interviewers want the why. Walk an AI interviewer through each fix, answer its follow-up questions, and get your explanation scored.',
    sample: (
      <>
        <span className="font-display text-lg font-bold text-ink">4/5</span> · You named
        the root cause
      </>
    ),
  },
];

const principles = [
  {
    icon: ShieldCheck,
    title: 'Nudges, not answers',
    text: 'The tutor never sees the solution, so it can’t hand it over. You still write every line.',
  },
  {
    icon: Eye,
    title: 'Grounded in your work',
    text: 'It reads your exercise, your code, your test results and the console, not a generic prompt.',
  },
  {
    icon: Gauge,
    title: 'Free, with a daily limit',
    text: 'Runs on Google’s Gemini free tier, with a daily question limit. Sign in to use it.',
  },
];

function AiCta() {
  const status = useSessionStore((state) => state.status);
  if (status === 'signed-in') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <StartButton />
        <p className="text-sm text-muted">
          Look for the <span className="font-semibold text-learn">Tutor</span> button in
          any exercise.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ButtonLink to="/signup" size="lg">
        <Sparkles className="size-4" aria-hidden />
        Create a free account
      </ButtonLink>
      <ButtonLink to="/signin" size="lg" variant="outline">
        Sign in
      </ButtonLink>
      <p className="w-full text-sm text-muted">
        Lessons, exercises and interviews work without an account. The AI coach needs one.
      </p>
    </div>
  );
}

/** What the AI does, and the rules it follows. */
export function AiSection() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-heading"
      className="relative scroll-mt-16 overflow-hidden border-t border-line py-20 sm:py-24"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--learn)_14%,transparent),transparent_70%)]"
      />
      <Container className="relative">
        <p className="flex items-center gap-2 font-semibold text-learn">
          <Sparkles className="size-4" aria-hidden />
          Learn with AI, not from it
        </p>
        <h2 id="ai-heading" className="mt-3 max-w-3xl text-3xl sm:text-5xl">
          An AI coach that makes you think
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-pretty text-muted">
          Most AI tools write the code for you, and you learn nothing. ReactPrep’s coach
          works like a good mentor: it looks at what you wrote, asks the right question,
          and leaves the typing to you.
        </p>

        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          {features.map(({ icon: Icon, tone, where, title, description, sample }) => (
            <li
              key={title}
              className="flex flex-col rounded-2xl border border-line bg-surface p-6"
            >
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-xl',
                  softTone[tone],
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <p className={cn('mt-5 text-sm font-semibold', textTone[tone])}>{where}</p>
              <h3 className="mt-1 text-2xl">{title}</h3>
              <p className="mt-2 flex-1 text-pretty text-muted">{description}</p>
              <p className="mt-5 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm text-muted">
                {sample}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-12 grid gap-6 border-y border-line py-8 md:grid-cols-3">
          {principles.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <dt className="flex items-start gap-3 font-semibold">
                <Icon className="mt-0.5 size-5 shrink-0 text-learn" aria-hidden />
                {title}
              </dt>
              <dd className="mt-1 pl-8 text-sm text-pretty text-muted">{text}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10">
          <AiCta />
        </div>
      </Container>
    </section>
  );
}
