import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from '@/app/routes';
import { reloadOnStaleChunks } from '@/app/staleChunks';
import { startProgressSync } from '@/features/progress/progress';
import { startThemeSync } from '@/features/theme/theme';
import '@/styles/index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element in index.html');

reloadOnStaleChunks();
startThemeSync();
startProgressSync();
const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
