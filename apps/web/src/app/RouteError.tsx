import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { PageMessage } from '@/components/layout/PageMessage';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { PageMeta } from '@/components/layout/PageMeta';
import { isChunkLoadError } from './staleChunks';

/** Shown when a page throws while rendering or its code fails to download. */
export function RouteError() {
  const error = useRouteError();
  const offline = isChunkLoadError(error) || !navigator.onLine;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main>
      <PageMeta title="Something went wrong · ReactPrep" noIndex />
      <PageMessage
        title={offline ? 'This page failed to load' : 'Something went wrong'}
        description={
          offline
            ? 'Part of the page couldn’t be downloaded. Check your connection, then reload.'
            : 'This page hit an error it couldn’t recover from. Your code and progress are saved in this browser, so reloading is safe.'
        }
        actions={
          <>
            <Button
              onClick={() => {
                window.location.reload();
              }}
            >
              Reload page
            </Button>
            {!offline && (
              <ButtonLink to="/" variant="outline">
                Go to the home page
              </ButtonLink>
            )}
          </>
        }
      />
    </main>
  );
}
