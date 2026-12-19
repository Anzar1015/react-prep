import { cn } from '@/lib/cn';

const orbits = [
  { angle: -30, stroke: 'stroke-learn', fill: 'fill-learn', delay: '0s' },
  { angle: 30, stroke: 'stroke-interview', fill: 'fill-interview', delay: '-6s' },
  { angle: 90, stroke: 'stroke-project', fill: 'fill-project', delay: '-11s' },
];

const ellipse = 'M 145 0 A 145 54 0 1 1 -145 0 A 145 54 0 1 1 145 0 Z';

/** Decorative atom. Each orbit carries the colour of one track. */
export function AtomOrbit({ className }: { className?: string }) {
  return (
    <svg viewBox="-160 -160 320 320" fill="none" className={className} aria-hidden>
      {orbits.map(({ angle, stroke, fill, delay }) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path d={ellipse} strokeWidth="2.5" className={cn(stroke, 'opacity-45')} />
          <circle
            r="7"
            className={cn(fill, 'animate-orbit')}
            style={{ offsetPath: `path('${ellipse}')`, animationDelay: delay }}
          />
        </g>
      ))}
      <rect x="-30" y="-30" width="60" height="60" rx="16" className="fill-ink" />
      <g
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-canvas"
      >
        <path d="M-7 -13 -19 0l12 13" />
        <path d="m-2 3 7 8 15 -22" />
      </g>
    </svg>
  );
}
