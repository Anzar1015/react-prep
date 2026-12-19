import { Menu, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { IconButton } from '@/components/ui/IconButton';
import { Logo } from '@/components/ui/Logo';
import { AccountLink } from '@/features/account/AccountLink';
import { ThemeToggle } from '@/features/theme/ThemeToggle';
import { Container } from './Container';
import { HeaderLinks } from './HeaderLinks';

const MENU_ID = 'mobile-menu';

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => {
    setMenuOpen(false);
  };

  const closeOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !menuOpen) return;
    closeMenu();
    event.currentTarget
      .querySelector<HTMLElement>(`[aria-controls="${MENU_ID}"]`)
      ?.focus();
  };

  return (
    // The handler only catches Escape bubbling up from the controls inside.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <header
      className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur"
      onKeyDown={closeOnEscape}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          aria-label="ReactPrep home"
          className="flex rounded-lg"
          onClick={closeMenu}
        >
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            <HeaderLinks />
          </nav>
          <ThemeToggle />
          <div className="hidden items-center md:flex">
            <AccountLink variant="header" />
          </div>
          <ButtonLink to="/learn" size="sm" className="ml-2 hidden md:inline-flex">
            Start learning
          </ButtonLink>
          <IconButton
            label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls={MENU_ID}
            className="md:hidden"
            onClick={() => {
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Menu className="size-5" aria-hidden />
            )}
          </IconButton>
        </div>
      </Container>
      <nav
        id={MENU_ID}
        aria-label="Mobile"
        hidden={!menuOpen}
        className="border-t border-line md:hidden"
      >
        <Container className="flex flex-col gap-1 py-3">
          <HeaderLinks onNavigate={closeMenu} />
          <AccountLink variant="menu" onNavigate={closeMenu} />
          <ButtonLink to="/learn" className="mt-2" onClick={closeMenu}>
            Start learning
          </ButtonLink>
        </Container>
      </nav>
    </header>
  );
}
