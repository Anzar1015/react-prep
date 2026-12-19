import { ArrowRight, Blocks, BookOpen, Bug, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Container } from '@/components/layout/Container';
import { softTone, type Tone } from '@/components/ui/tone';
import { bugs } from '@/content/bugs';
import { chapters } from '@/content/chapters';
import { projects } from '@/content/projects';
import type { TrackId } from '@/content/types';
import { trackPath } from '@/features/curriculum/filterCatalog';
import { cn } from '@/lib/cn';

interface TrackCard {
  track: TrackId;
  tone: Tone;
  icon: LucideIcon;
  title: string;
  description: string;
  link: string;
}

const tracks: TrackCard[] = [
  {
    track: 'chapters',
    tone: 'learn',
    icon: BookOpen,
    title: 'Learn',
    description:
      'One idea per chapter, from JSX to React 19 form actions. Read a little, then write the code yourself.',
    link: `See all ${chapters.length} chapters`,
  },
  {
    track: 'bugs',
    tone: 'interview',
    icon: Bug,
    title: 'Fix',
    description:
      'Broken components with the mistakes that come up in interviews. Each has a difficulty and a time budget.',
    link: `See all ${bugs.length} bugs`,
  },
  {
    track: 'projects',
    tone: 'project',
    icon: Blocks,
    title: 'Build',
    description:
      'Small apps made in three steps. Each step adds a feature to the code you already wrote.',
    link: `See all ${projects.length} projects`,
  },
];

export function TracksSection() {
  return (
    <section className="pb-20 sm:pb-24">
      <Container>
        <h2 className="text-3xl sm:text-4xl">Three ways to practise</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {tracks.map(({ track, tone, icon: Icon, title, description, link }) => (
            <Link
              key={track}
              to={trackPath(track)}
              className="group flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-line-strong"
            >
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-lg',
                  softTone[tone],
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-2xl">{title}</h3>
              <p className="mt-2 mb-6 text-pretty text-muted">{description}</p>
              <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold">
                {link}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
