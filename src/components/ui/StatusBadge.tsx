import { Badge, type BadgeSize, type BadgeTone } from './Badge';

export interface StatusBadgeProps {
  status: string;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

const STATUS_MAP: Record<string, { tone: BadgeTone; label?: string; pulse?: boolean }> = {
  // Matter statuses
  active: { tone: 'accent' },
  urgent: { tone: 'rose', pulse: true },
  'reserved for orders': { tone: 'indigo' },
  'order reserved': { tone: 'indigo' },
  disposed: { tone: 'emerald' },
  archived: { tone: 'neutral' },

  // Cause list & Display board
  listed: { tone: 'emerald' },
  'yellow alert': { tone: 'amber', pulse: true },
  'in session': { tone: 'emerald', pulse: true },
  'passed over': { tone: 'amber' },
  'passing over': { tone: 'amber' },
  'rising for lunch': { tone: 'neutral' },
  adjourned: { tone: 'rose' },
  closed: { tone: 'neutral' },

  // Conflict check
  cleared: { tone: 'emerald' },
  pending: { tone: 'amber' },
  flagged: { tone: 'rose' },

  // Tasks
  todo: { tone: 'neutral', label: 'To Do' },
  in_progress: { tone: 'accent', label: 'In Progress' },
  'in progress': { tone: 'accent' },
  in_review: { tone: 'indigo', label: 'In Review' },
  'in review': { tone: 'indigo' },
  done: { tone: 'emerald', label: 'Done' },

  // Portal access
  invited: { tone: 'amber' },
  disabled: { tone: 'neutral' },

  // Case lifecycle stages
  admission: { tone: 'accent' },
  'notice issued': { tone: 'accent' },
  'pleadings complete': { tone: 'indigo' },
  'framing of issues': { tone: 'indigo' },
  evidence: { tone: 'amber' },
  arguments: { tone: 'amber' },
  'final disposal': { tone: 'emerald' },
};

export function StatusBadge({ status, size = 'sm', dot = true, pulse, className }: StatusBadgeProps) {
  const key = status.trim().toLowerCase();
  const config = STATUS_MAP[key] ?? { tone: 'neutral' as BadgeTone };
  return (
    <Badge
      tone={config.tone}
      size={size}
      dot={dot}
      pulse={pulse ?? config.pulse}
      className={className}
    >
      {config.label ?? status}
    </Badge>
  );
}
