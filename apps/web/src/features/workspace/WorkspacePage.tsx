import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { Suspense, use, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PageMessage } from '@/components/layout/PageMessage';
import { PageMeta } from '@/components/layout/PageMeta';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Dialog } from '@/components/ui/Dialog';
import { exercisePath, findExercise, neighbours } from '@/content/catalog';
import { loadExerciseContent, type ExerciseContent } from '@/content/exerciseContent';
import type { Exercise } from '@/content/types';
import { useTutorAvailable } from '@/features/tutor/tutorStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { ExerciseNav } from './ExerciseNav';
import { DesktopWorkspace } from './layouts/DesktopWorkspace';
import { MobileWorkspace } from './layouts/MobileWorkspace';
import { useCheckShortcut } from './useCheckShortcut';
import { useExerciseSession } from './useExerciseSession';
import { WorkspaceHeader } from './WorkspaceHeader';
import { useWorkspacePrefs } from './workspacePrefs';

function Session({
  exercise,
  content,
  isDesktop,
}: {
  exercise: Exercise;
  content: ExerciseContent;
  isDesktop: boolean;
}) {
  const session = useExerciseSession(exercise, content);
  useCheckShortcut(session.runChecks);

  return isDesktop ? (
    <DesktopWorkspace session={session} />
  ) : (
    <MobileWorkspace session={session} />
  );
}

function ExerciseContentLoader({
  exercise,
  isDesktop,
}: {
  exercise: Exercise;
  isDesktop: boolean;
}) {
  const content = use(loadExerciseContent(exercise.id));
  if (!content) {
    const { next } = neighbours(exercise.id);
    return (
      <PageMessage
        title="This exercise isn't available"
        description="Its lesson, starter code and tests couldn't be found. Pick another exercise from the curriculum."
        actions={
          <>
            <ButtonLink to="/learn">Back to curriculum</ButtonLink>
            {next && (
              <ButtonLink to={exercisePath(next.id)} variant="outline">
                Next exercise
              </ButtonLink>
            )}
          </>
        }
      />
    );
  }
  return <Session exercise={exercise} content={content} isDesktop={isDesktop} />;
}

function Loading() {
  return (
    <div
      role="status"
      className="flex h-full items-center justify-center gap-2 text-muted"
    >
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      Loading exercise
    </div>
  );
}

function Workspace({ exercise }: { exercise: Exercise }) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const sidebarOpen = useWorkspacePrefs((state) => state.sidebarOpen);
  const toggleSidebar = useWorkspacePrefs((state) => state.toggleSidebar);
  const tutorOpen = useWorkspacePrefs((state) => state.tutorOpen);
  const setTutorOpen = useWorkspacePrefs((state) => state.setTutorOpen);
  const tutorAvailable = useTutorAvailable();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  return (
    <div className="flex h-dvh flex-col bg-canvas">
      <PageMeta
        title={`${exercise.title} · ReactPrep`}
        description={exercise.summary}
        path={exercisePath(exercise.id)}
      />
      <WorkspaceHeader
        exercise={exercise}
        navOpen={isDesktop ? sidebarOpen : drawerOpen}
        onToggleNav={
          isDesktop
            ? toggleSidebar
            : () => {
                setDrawerOpen(true);
              }
        }
        // Narrow screens have a Tutor tab instead.
        tutor={
          isDesktop && tutorAvailable
            ? {
                open: tutorOpen,
                onToggle: () => {
                  setTutorOpen(!tutorOpen);
                },
              }
            : undefined
        }
      />
      <div className="flex min-h-0 flex-1">
        {isDesktop && sidebarOpen && (
          <aside className="w-64 shrink-0 overflow-y-auto border-r border-line">
            <ExerciseNav currentId={exercise.id} />
          </aside>
        )}
        <main className="min-w-0 flex-1">
          <Suspense fallback={<Loading />}>
            <ExerciseContentLoader exercise={exercise} isDesktop={isDesktop} />
          </Suspense>
        </main>
      </div>
      {!isDesktop && (
        <Dialog
          variant="drawer"
          title="Exercises"
          open={drawerOpen}
          onClose={closeDrawer}
        >
          <Link
            to="/learn"
            className="mx-3 mt-3 flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-learn hover:bg-raised"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Curriculum
          </Link>
          <ExerciseNav currentId={exercise.id} onNavigate={closeDrawer} />
        </Dialog>
      )}
    </div>
  );
}

export function WorkspacePage() {
  const { exerciseId } = useParams();
  const exercise = findExercise(exerciseId);

  if (!exercise) {
    return (
      <main>
        <PageMeta title="Exercise not found · ReactPrep" noIndex />
        <PageMessage
          title="Exercise not found"
          description="This address doesn't match any exercise. Pick one from the curriculum."
          actions={<ButtonLink to="/learn">Back to curriculum</ButtonLink>}
        />
      </main>
    );
  }
  // A new key per exercise resets all its state when moving to the next one.
  return <Workspace key={exercise.id} exercise={exercise} />;
}
