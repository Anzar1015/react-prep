import { Search } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { trackPath, type TrackFilter } from './filterCatalog';

const filters: { track: TrackFilter; label: string }[] = [
  { track: 'all', label: 'All' },
  { track: 'chapters', label: 'Learn' },
  { track: 'bugs', label: 'Fix' },
  { track: 'projects', label: 'Build' },
];

interface CurriculumFiltersProps {
  track: TrackFilter;
  query: string;
  onQueryChange: (query: string) => void;
}

export function CurriculumFilters({
  track,
  query,
  onQueryChange,
}: CurriculumFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <nav
        aria-label="Tracks"
        className="grid grid-cols-4 rounded-lg border border-line bg-surface p-1 sm:flex"
      >
        {filters.map((filter) => (
          <Link
            key={filter.track}
            to={trackPath(filter.track)}
            replace
            preventScrollReset
            aria-current={filter.track === track ? 'page' : undefined}
            className={cn(
              'rounded-md px-4 py-2 text-center text-sm font-semibold transition-colors',
              filter.track === track
                ? 'bg-learn text-on-accent'
                : 'text-muted hover:text-ink',
            )}
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      <div className="relative sm:w-72">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
          }}
          aria-label="Search exercises"
          placeholder="Search, e.g. useEffect"
          className="h-11 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-10 text-base placeholder:text-faint sm:text-sm"
        />
      </div>
    </div>
  );
}
