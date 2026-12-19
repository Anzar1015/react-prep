import type { RouteObject } from 'react-router';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { loadExerciseContent } from '@/content/exerciseContent';
import { loadCodeEditor } from '@/features/workspace/editor/loadCodeEditor';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';
import { RouteRoot } from './RouteRoot';

/** Left out of production builds. */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'styleguide',
        lazy: async () => ({
          Component: (await import('@/features/styleguide/StyleguidePage'))
            .StyleguidePage,
        }),
      },
    ]
  : [];

/**
 * Starts the downloads a workspace needs in parallel with the page's own code,
 * instead of one after another. Errors surface later, when the page reads them.
 */
function preloadWorkspace(exerciseId?: string) {
  if (exerciseId) loadExerciseContent(exerciseId).catch(() => undefined);
  loadCodeEditor().catch(() => undefined);
  return null;
}

/** Pages load on demand, so each visit downloads only the code it needs. */
export const routes: RouteObject[] = [
  {
    Component: RouteRoot,
    ErrorBoundary: RouteError,
    HydrateFallback: () => null,
    children: [
      {
        Component: SiteLayout,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/features/landing/LandingPage')).LandingPage,
            }),
          },
          {
            path: 'learn',
            lazy: async () => ({
              Component: (await import('@/features/curriculum/CurriculumPage'))
                .CurriculumPage,
            }),
          },
          {
            path: 'interview',
            lazy: async () => ({
              Component: (await import('@/features/interview/InterviewPage'))
                .InterviewPage,
            }),
          },
          {
            path: 'interview/results/:resultId',
            lazy: async () => ({
              Component: (await import('@/features/interview/InterviewResultsPage'))
                .InterviewResultsPage,
            }),
          },
          {
            path: 'signin',
            lazy: async () => ({
              Component: (await import('@/features/account/AuthPage')).SignInPage,
            }),
          },
          {
            path: 'signup',
            lazy: async () => ({
              Component: (await import('@/features/account/AuthPage')).SignUpPage,
            }),
          },
          {
            path: 'account',
            lazy: async () => ({
              Component: (await import('@/features/account/AccountPage')).AccountPage,
            }),
          },
          ...devRoutes,
          { path: '*', Component: NotFoundPage },
        ],
      },
      {
        path: 'interview/session',
        loader: () => preloadWorkspace(),
        lazy: async () => ({
          Component: (await import('@/features/interview/InterviewSessionPage'))
            .InterviewSessionPage,
        }),
      },
      {
        path: 'learn/:exerciseId',
        loader: ({ params }) => preloadWorkspace(params.exerciseId),
        lazy: async () => ({
          Component: (await import('@/features/workspace/WorkspacePage')).WorkspacePage,
        }),
      },
    ],
  },
];
