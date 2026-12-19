import { Link, NavLink } from 'react-router';
import { cn } from '@/lib/cn';

const linkStyle =
  'rounded-lg px-3 py-2.5 text-base font-medium transition-colors hover:text-ink md:py-2 md:text-sm';

const pageLinks = [
  { to: '/learn', label: 'Curriculum' },
  { to: '/interview', label: 'Mock interview' },
];

export function HeaderLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Link
        to="/#how-it-works"
        className={cn(linkStyle, 'text-muted')}
        onClick={onNavigate}
      >
        How it works
      </Link>
      {pageLinks.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(linkStyle, isActive ? 'text-learn' : 'text-muted')
          }
        >
          {label}
        </NavLink>
      ))}
    </>
  );
}
