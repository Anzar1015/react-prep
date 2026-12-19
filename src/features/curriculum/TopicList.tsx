import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

export function TopicList({
  topics,
  className,
}: {
  topics: string[];
  className?: string;
}) {
  return (
    <ul aria-label="Topics" className={cn('flex flex-wrap gap-1.5', className)}>
      {topics.map((topic) => (
        <li key={topic} className="flex">
          <Badge className="font-medium whitespace-nowrap">{topic}</Badge>
        </li>
      ))}
    </ul>
  );
}
