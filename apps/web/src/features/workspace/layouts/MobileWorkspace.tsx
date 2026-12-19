import { useState, type ReactNode } from 'react';
import { Tabs } from '@/components/ui/Tabs';
import { TutorPanel } from '@/features/tutor/TutorPanel';
import { useTutorAvailable } from '@/features/tutor/tutorStore';
import { cn } from '@/lib/cn';
import { tabIds } from '@/lib/tabs';
import { ChecksPane } from '../panes/ChecksPane';
import { EditorPane } from '../panes/EditorPane';
import { LessonPane } from '../panes/LessonPane';
import { PreviewPane } from '../panes/PreviewPane';
import type { ExerciseSession } from '../useExerciseSession';

type MobileTab = 'lesson' | 'code' | 'preview' | 'tests' | 'tutor';

/** One pane at a time. All stay mounted, so switching keeps the editor and preview. */
export function MobileWorkspace({ session }: { session: ExerciseSession }) {
  const [chosenTab, setTab] = useState<MobileTab>('lesson');
  const showTutor = useTutorAvailable() && session.mode === 'practice';
  // Signing out while on the Tutor tab falls back to the lesson.
  const tab = chosenTab === 'tutor' && !showTutor ? 'lesson' : chosenTab;
  const results = session.check.status === 'done' ? session.check.results : null;
  const passed = results?.filter((result) => result.passed).length;

  const check = () => {
    setTab('tests');
    void session.runChecks();
  };

  const panes: Partial<Record<MobileTab, ReactNode>> = {
    lesson: <LessonPane session={session} headerHidden />,
    code: <EditorPane session={session} onCheck={check} />,
    preview: <PreviewPane session={session} />,
    tests: <ChecksPane session={session} />,
    ...(showTutor && { tutor: <TutorPanel session={session} headerHidden /> }),
  };

  return (
    <div className="flex h-full flex-col">
      <Tabs
        idPrefix="workspace"
        label="Workspace"
        value={tab}
        onChange={setTab}
        className={cn(
          'grid shrink-0 border-b border-line bg-canvas',
          showTutor ? 'grid-cols-5' : 'grid-cols-4',
        )}
        tabClassName="h-11 border-b-2 border-transparent aria-selected:border-learn"
        items={[
          { id: 'lesson', label: 'Lesson' },
          { id: 'code', label: 'Code' },
          { id: 'preview', label: 'Preview' },
          {
            id: 'tests',
            label:
              passed === undefined ? 'Tests' : `Tests ${passed}/${results?.length ?? 0}`,
          },
          ...(showTutor ? [{ id: 'tutor' as const, label: 'Tutor' }] : []),
        ]}
      />
      {(Object.keys(panes) as MobileTab[]).map((id) => {
        const ids = tabIds('workspace', id);
        return (
          <div
            key={id}
            id={ids.panel}
            role="tabpanel"
            aria-labelledby={ids.tab}
            hidden={tab !== id}
            className="min-h-0 flex-1"
          >
            {panes[id]}
          </div>
        );
      })}
    </div>
  );
}
