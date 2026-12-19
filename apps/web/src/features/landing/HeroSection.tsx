import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { bugs } from '@/content/bugs';
import { exercises } from '@/content/catalog';
import { chapters } from '@/content/chapters';
import { projects } from '@/content/projects';
import { AtomOrbit } from './AtomOrbit';
import { StartButton } from './StartButton';

const stats = [
  { value: chapters.length, label: 'guided chapters' },
  { value: bugs.length, label: 'bugs to fix' },
  { value: projects.length, label: 'projects to build' },
  { value: exercises.length, label: 'exercises in total' },
];

export function HeroSection() {
  return (
    <section>
      <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div>
          <h1 className="text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Learn React by writing it
          </h1>
          <p className="mt-6 max-w-xl text-lg text-pretty text-muted sm:text-xl">
            For people who know JavaScript and have a React interview ahead. Work through
            short chapters, fix the bugs interviewers like to ask about, then do it
            against the clock.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StartButton />
            <ButtonLink to="/interview" size="lg" variant="outline">
              Try a mock interview
              <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
          </div>
        </div>
        <AtomOrbit className="mx-auto w-full max-w-72 sm:max-w-sm lg:max-w-md" />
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
