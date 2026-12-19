import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useThemeStore } from './theme';

export function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const Icon = next === 'light' ? Sun : Moon;

  return (
    <IconButton label={`Switch to ${next} theme`} onClick={toggleTheme}>
      <Icon className="size-4.5" aria-hidden />
    </IconButton>
  );
}
