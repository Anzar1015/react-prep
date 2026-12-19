import { Link, useLocation } from 'react-router';
import { buttonStyles } from '@/components/ui/buttonStyles';
import { cn } from '@/lib/cn';
import { useSessionStore } from './session';

function initials(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 0 ? words.slice(0, 2).map((word) => word[0]) : [email[0]];
  return letters.join('').toUpperCase();
}

/**
 * "Sign in", or the learner's initials linking to their account. Nothing while
 * the session loads, or when there's no server to sign in to.
 */
export function AccountLink({
  variant,
  onNavigate,
}: {
  /** `header` sits in the top bar; `menu` is a full-width row in the mobile menu. */
  variant: 'header' | 'menu';
  onNavigate?: () => void;
}) {
  const status = useSessionStore((state) => state.status);
  const user = useSessionStore((state) => state.user);
  const { pathname } = useLocation();

  if (user) {
    const label = `Your account (${user.name || user.email})`;
    return variant === 'header' ? (
      <Link
        to="/account"
        aria-label={label}
        title={label}
        className="ml-1 flex size-9 items-center justify-center rounded-full bg-learn/12 text-sm font-semibold text-learn ring-learn/40 transition hover:ring-2"
        onClick={onNavigate}
      >
        {initials(user.name, user.email)}
      </Link>
    ) : (
      <Link
        to="/account"
        className="rounded-lg px-3 py-2.5 text-base font-medium text-muted hover:text-ink"
        onClick={onNavigate}
      >
        Your account
      </Link>
    );
  }

  if (status !== 'signed-out') return null;
  const to =
    pathname === '/' || pathname === '/signin' || pathname === '/signup'
      ? '/signin'
      : `/signin?returnTo=${encodeURIComponent(pathname)}`;
  return (
    <Link
      to={to}
      className={cn(
        variant === 'header'
          ? buttonStyles({ variant: 'ghost', size: 'sm' })
          : 'rounded-lg px-3 py-2.5 text-base font-medium text-muted hover:text-ink',
      )}
      onClick={onNavigate}
    >
      Sign in
    </Link>
  );
}
