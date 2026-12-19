import type { ReactNode } from 'react';
import { Container } from './Container';

interface PageMessageProps {
  title: string;
  description: ReactNode;
  /** Buttons or links shown under the description. */
  actions?: ReactNode;
}

/** Centred message for pages with a single thing to say, such as a 404. */
export function PageMessage({ title, description, actions }: PageMessageProps) {
  return (
    <Container className="flex max-w-2xl flex-col items-center py-24 text-center sm:py-32">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg text-pretty text-muted">{description}</p>
      {actions && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      )}
    </Container>
  );
}
