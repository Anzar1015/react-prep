import { Container } from '@/components/layout/Container';

const steps = [
  {
    title: 'Read the brief',
    description:
      'A short explanation of one idea, with an example and a clear description of what to build or repair.',
  },
  {
    title: 'Write the code',
    description:
      'Edit a real component next to its live preview. The result updates as you type.',
  },
  {
    title: 'Check your work',
    description:
      'Tests click, type and read the page the way a user would. Stuck? Ask the AI tutor for a nudge, or open a hint.',
  },
  {
    title: 'Get a second opinion',
    description:
      'Once every test passes, an AI code review shows what a senior engineer would change, and why.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-t border-line py-20 sm:py-24"
    >
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <h2 className="text-3xl sm:text-4xl">How an exercise works</h2>
          <p className="mt-4 max-w-md text-lg text-pretty text-muted">
            Every chapter, bug and project step follows the same four moves, with the AI
            coach on hand for the last two.
          </p>
        </div>
        <ol className="divide-y divide-line">
          {steps.map(({ title, description }, index) => (
            <li key={title} className="flex gap-5 py-6 first:pt-0 last:pb-0">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-learn/12 font-display text-lg font-bold text-learn"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-xl">{title}</h3>
                <p className="mt-1.5 max-w-prose text-pretty text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
