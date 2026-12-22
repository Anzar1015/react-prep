import { ArrowRight, Sparkles } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { bugs } from '@/content/bugs';
import { exercises } from '@/content/catalog';
import { chapters } from '@/content/chapters';
import { projects } from '@/content/projects';
import { StartButton } from './StartButton';
import { TutorDemo } from './TutorDemo';

const stats = [
  { value: chapters.length, label: 'guided chapters' },
  { value: bugs.length, label: 'bugs to fix' },
  { value: projects.length, label: 'projects to build' },
  { value: exercises.length, label: 'exercises in total' },
];

export function HeroSection() {
  return (
    <section className="overflow-x-clip">
      <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div className="min-w-0">
          <a
            href="#ai"
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-learn/30 bg-learn/8 px-3.5 py-1.5 text-sm font-semibold text-learn transition-colors hover:bg-learn/14"
          >
            <Sparkles className="size-4" aria-hidden />
            AI tutor, code reviews and interview debriefs
            <ArrowRight className="size-3.5" aria-hidden />
          </a>
          <h1 className="text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Learn React by writing it, with an{' '}
            <span className="bg-linear-to-r from-learn via-interview to-project bg-clip-text text-transparent">
              AI coach
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-pretty text-muted sm:text-xl">
            For people who know JavaScript and have a React interview ahead. Write real
            components in your browser, ask the AI tutor when you’re stuck, get your
            solutions reviewed, then explain your fixes to an AI interviewer.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StartButton />
            <ButtonLink to="/interview" size="lg" variant="outline">
              Try a mock interview
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
          </div>
        </div>
        <TutorDemo className="mx-auto w-full max-w-md min-w-0 lg:max-w-none" />
      </Container>
      <Container>
        <dl className="grid grid-cols-2 gap-y-6 border-y border-line py-8 md:grid-cols-4">
          {stats.map(({ value, label }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-muted">{label}</dt>
              <dd className="font-display text-4xl font-bold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
