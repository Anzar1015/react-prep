import { Link } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { Container } from './Container';

const links = [
  { to: '/learn', label: 'Curriculum' },
  { to: '/interview', label: 'Mock interview' },
  { to: '/#how-it-works', label: 'How it works' },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-muted">
            Your progress is saved in this browser. Sign in to keep it on every device.
          </p>
          <p className="mt-2 text-sm text-muted">
            Built by{' '}
            <a
            target='blank'
              href="https://devhub-anzar.vercel.app/profile"
              className="rounded font-semibold text-learn underline-offset-4 hover:underline"
            >
              Anzar
            </a>
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="rounded text-muted transition-colors hover:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </Container>
    </footer>
  );
}
