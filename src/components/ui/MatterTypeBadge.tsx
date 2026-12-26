import { cn } from '@/lib/utils';

export interface MatterTypeBadgeProps {
  type: string;
  className?: string;
}

const CORRIDOR_COLORS: Record<string, string> = {
  writ: 'var(--corridor-writ)',
  civil: 'var(--corridor-civil)',
  criminal: 'var(--corridor-criminal)',
  commercial: 'var(--corridor-commercial)',
  insolvency: 'var(--corridor-insolvency)',
  arbitration: 'var(--corridor-arbitration)',
  consumer: 'var(--corridor-consumer)',
};

export function MatterTypeBadge({ type, className }: MatterTypeBadgeProps) {
  const key = type.trim().toLowerCase();
  const color = CORRIDOR_COLORS[key] ?? 'var(--text-muted)';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border border-subtle bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary whitespace-nowrap',
        className
      )}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {type}
    </span>
  );
}
