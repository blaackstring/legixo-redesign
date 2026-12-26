import { Badge, type BadgeSize, type BadgeTone } from './Badge';

export interface PriorityBadgeProps {
  priority: string;
  size?: BadgeSize;
  className?: string;
}

const PRIORITY_MAP: Record<string, { tone: BadgeTone; label: string }> = {
  urgent: { tone: 'rose', label: 'Urgent' },
  high: { tone: 'amber', label: 'High' },
  medium: { tone: 'accent', label: 'Medium' },
  low: { tone: 'neutral', label: 'Low' },
};

export function PriorityBadge({ priority, size = 'sm', className }: PriorityBadgeProps) {
  const key = priority.trim().toLowerCase();
  const config = PRIORITY_MAP[key] ?? { tone: 'neutral' as BadgeTone, label: priority };
  return (
    <Badge tone={config.tone} size={size} dot className={className}>
      {config.label}
    </Badge>
  );
}
