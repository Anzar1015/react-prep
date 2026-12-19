import { PageMessage } from '@/components/layout/PageMessage';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { PageMeta } from '@/components/layout/PageMeta';

export function NotFoundPage() {
  return (
    <>
      <PageMeta title="Page not found · ReactPrep" noIndex />
      <PageMessage
        title="Page not found"
        description="This address doesn't match any page. The link may be old or mistyped."
        actions={
          <>
            <ButtonLink to="/learn">Open curriculum</ButtonLink>
            <ButtonLink to="/" variant="outline">
              Go home
            </ButtonLink>
          </>
        }
      />
    </>
  );
}
