import { ArrowRight, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { solidTone } from '@/components/ui/tone';
import { cn } from '@/lib/cn';
import { PageMeta } from '@/components/layout/PageMeta';

const accents = [
  { name: 'Learn', tone: 'learn', use: 'Chapters, main actions' },
  { name: 'Interview', tone: 'interview', use: 'Bugs, timers' },
  { name: 'Project', tone: 'project', use: 'Multi-step builds' },
  { name: 'Success', tone: 'success', use: 'Passing, complete' },
] as const;

const neutrals = [
  { name: 'Canvas', swatch: 'bg-canvas' },
  { name: 'Surface', swatch: 'bg-surface' },
  { name: 'Raised', swatch: 'bg-raised' },
  { name: 'Line', swatch: 'bg-line' },
  { name: 'Faint', swatch: 'bg-faint' },
  { name: 'Muted', swatch: 'bg-muted' },
  { name: 'Ink', swatch: 'bg-ink' },
];

const codeSample = `const [count, setCount] = useState(0);
const increment = () => setCount((c) => c + 1);`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-10">
      <h2 className="mb-6 text-2xl">{title}</h2>
      {children}
    </section>
  );
}

/** Development-only reference for the design system. */
export function StyleguidePage() {
  return (
    <Container className="py-12">
      <PageMeta title="Style guide · ReactPrep" noIndex />
      <h1 className="text-4xl sm:text-5xl">Style guide</h1>
      <p className="mt-3 mb-10 max-w-prose text-lg text-muted">
        Colours, type and shared components. Use the theme button in the header to compare
        light and dark.
      </p>

      <Section title="Colour">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {accents.map(({ name, tone, use }) => (
            <Card key={name} className="overflow-hidden p-0">
              <div className={cn('h-20', solidTone[tone])} />
              <div className="p-4">
                <p className="font-semibold">{name}</p>
                <p className="text-sm text-muted">{use}</p>
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          {neutrals.map(({ name, swatch }) => (
            <div key={name} className="text-sm text-muted">
              <div
                className={cn(
                  'mb-2 h-12 w-20 rounded-lg border border-line-strong',
                  swatch,
                )}
              />
              {name}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="space-y-5">
          <p className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Bricolage Grotesque
          </p>
          <p className="max-w-prose text-lg">
            Hanken Grotesk sets body text. React re-renders a component when its state
            changes, then updates only the parts of the page that differ.
          </p>
          <p className="text-muted">
            Muted text, for descriptions and supporting detail.
          </p>
          <p className="text-sm text-faint">Faint text, for captions and metadata.</p>
          <pre className="overflow-x-auto rounded-xl border border-line bg-surface p-4 font-mono text-sm">
            {codeSample}
          </pre>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">
            Start learning <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Button size="lg" variant="interview">
            Start interview
          </Button>
          <Button>Check code</Button>
          <Button variant="outline">Show hint</Button>
          <Button variant="ghost">Reset code</Button>
          <Button size="sm">Next</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Badges and progress">
        <div className="mb-6 flex flex-wrap gap-2">
          <Badge tone="learn">Chapter 3</Badge>
          <Badge tone="interview">Hard</Badge>
          <Badge tone="project">Medium</Badge>
          <Badge tone="success">
            <Check className="size-3.5" aria-hidden /> Completed
          </Badge>
          <Badge>useState</Badge>
        </div>
        <div className="grid max-w-xl gap-4">
          {accents.map(({ name, tone }, index) => (
            <ProgressBar
              key={name}
              label={`${name} example`}
              value={8 - index * 2}
              max={10}
              tone={tone}
            />
          ))}
        </div>
      </Section>
    </Container>
  );
}
