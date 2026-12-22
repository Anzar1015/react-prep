import { useLayoutEffect } from 'react';
import { Container } from '@/components/layout/Container';
import { AiSection } from './AiSection';
import { BugDemo } from './BugDemo';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { InterviewSection } from './InterviewSection';
import { StartButton } from './StartButton';
import { TracksSection } from './TracksSection';
import { PageMeta } from '@/components/layout/PageMeta';

export function LandingPage() {
  // Smooth scrolling for the in-page links, only here: elsewhere it would animate
  // the jump to the top on every route change. A layout effect, so it is gone
  // before the next page restores its scroll position.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.smoothScroll = '';
    return () => {
      delete root.dataset.smoothScroll;
    };
  }, []);

  return (
    <>
      <PageMeta
        title="ReactPrep · Learn React by writing it, with an AI coach"
        description="Learn React by writing it, with an AI tutor that nudges instead of solving. Guided chapters, real bugs to fix, AI code reviews and timed mock interviews with an AI debrief, all in your browser."
        path="/"
      />
      <HeroSection />
      <section className="py-20 sm:py-24">
        <Container>
          <h2 className="text-3xl sm:text-4xl">Can you spot this one?</h2>
          <p className="mt-4 mb-8 max-w-2xl text-lg text-pretty text-muted">
            The button should add three points. This code is running on the page right
            now, so click it and see what happens.
          </p>
          <BugDemo />
        </Container>
      </section>
      <AiSection />
      <TracksSection />
      <HowItWorksSection />
      <InterviewSection />
      <section className="py-20 sm:py-28">
        <Container className="flex flex-col items-center text-center">
          <h2 className="max-w-2xl text-4xl sm:text-5xl">
            Open an exercise and start typing
          </h2>
          <p className="mt-4 mb-8 text-lg text-muted">
            It runs in this tab, with nothing to install, and the AI tutor is one click
            away when you get stuck.
          </p>
          <StartButton />
        </Container>
      </section>
    </>
  );
}
