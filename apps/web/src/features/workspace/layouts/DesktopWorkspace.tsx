import { Group, Panel, Separator, useDefaultLayout } from 'react-resizable-panels';
import { TutorPanel } from '@/features/tutor/TutorPanel';
import { useTutorAvailable } from '@/features/tutor/tutorStore';
import { cn } from '@/lib/cn';
import { ChecksPane } from '../panes/ChecksPane';
import { EditorPane } from '../panes/EditorPane';
import { LessonPane } from '../panes/LessonPane';
import { PreviewPane } from '../panes/PreviewPane';
import type { ExerciseSession } from '../useExerciseSession';
import { useWorkspacePrefs } from '../workspacePrefs';

/** A 6px drag target with a 1px line in the middle. */
function ResizeHandle({ direction }: { direction: 'columns' | 'rows' }) {
  return (
    <Separator
      className={cn(
        'relative shrink-0 bg-canvas outline-none',
        'before:absolute before:bg-line before:transition-colors',
        'focus-visible:before:bg-learn data-[separator=active]:before:bg-learn data-[separator=hover]:before:bg-learn',
        direction === 'columns'
          ? 'w-1.5 before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2'
          : 'h-1.5 before:inset-x-0 before:top-1/2 before:h-px before:-translate-y-1/2',
      )}
    />
  );
}

/**
 * Lesson and editor on the left, preview and tests on the right; every split
 * resizes. In practice, the AI tutor can open beside them.
 */
export function DesktopWorkspace({ session }: { session: ExerciseSession }) {
  const tutorAvailable = useTutorAvailable();
  const tutorOpen = useWorkspacePrefs((state) => state.tutorOpen);
  const setTutorOpen = useWorkspacePrefs((state) => state.setTutorOpen);
  const showTutor = tutorAvailable && tutorOpen && session.mode === 'practice';

  return (
    <div className="flex h-full">
      <div className="min-w-0 flex-1">
        <Panels session={session} />
      </div>
      {showTutor && (
        <aside
          aria-label="Tutor"
          className="w-[22rem] shrink-0 border-l border-line xl:w-96"
        >
          <TutorPanel
            session={session}
            onClose={() => {
              setTutorOpen(false);
            }}
          />
        </aside>
      )}
    </div>
  );
}

function Panels({ session }: { session: ExerciseSession }) {
  const columns = useDefaultLayout({ id: 'reactprep-columns' });
  const left = useDefaultLayout({ id: 'reactprep-left' });
  const right = useDefaultLayout({ id: 'reactprep-right' });

  return (
    <Group orientation="horizontal" className="h-full" {...columns}>
      <Panel id="left" defaultSize="52" minSize={340}>
        <Group orientation="vertical" {...left}>
          <Panel id="lesson" defaultSize="42" minSize={120}>
            <LessonPane session={session} />
          </Panel>
          <ResizeHandle direction="rows" />
          <Panel id="editor" minSize={160}>
            <EditorPane session={session} />
          </Panel>
        </Group>
      </Panel>
      <ResizeHandle direction="columns" />
      <Panel id="right" minSize={300}>
        <Group orientation="vertical" {...right}>
          <Panel id="preview" defaultSize="58" minSize={120}>
            <PreviewPane session={session} />
          </Panel>
          <ResizeHandle direction="rows" />
          <Panel id="checks" minSize={120}>
            <ChecksPane session={session} />
          </Panel>
        </Group>
      </Panel>
    </Group>
  );
}
