import { useState, type ReactNode } from 'react';
import { Tabs } from '@/components/ui/Tabs';
import { tabIds } from '@/lib/tabs';
import { ChecksPane } from '../panes/ChecksPane';
import { EditorPane } from '../panes/EditorPane';
import { LessonPane } from '../panes/LessonPane';
import { PreviewPane } from '../panes/PreviewPane';
import type { ExerciseSession } from '../useExerciseSession';

type MobileTab = 'lesson' | 'code' | 'preview' | 'tests';

/** One pane at a time. All stay mounted, so switching keeps the editor and preview. */
export function MobileWorkspace({ session }: { session: ExerciseSession }) {
  const [tab, setTab] = useState<MobileTab>('lesson');
  const results = session.check.status === 'done' ? session.check.results : null;
  const passed = results?.filter((result) => result.passed).length;

  const check = () => {
    setTab('tests');
    void session.runChecks();
  };

  const panes: Record<MobileTab, ReactNode> = {
    lesson: <LessonPane session={session} headerHidden />,
    code: <EditorPane session={session} onCheck={check} />,
    preview: <PreviewPane session={session} />,
    tests: <ChecksPane session={session} />,
  };

  return (
    <div className="flex h-full flex-col">
      <Tabs
        idPrefix="workspace"
        label="Workspace"
        value={tab}
        onChange={setTab}
        className="grid shrink-0 grid-cols-4 border-b border-line bg-canvas"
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
