import React from 'react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-strong bg-surface-subtle/50 text-center',
        compact ? 'px-5 py-8 gap-2.5' : 'px-6 py-12 gap-3',
        className
      )}
    >
      {icon && (
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-ink-muted">
          {icon}
        </div>
      )}
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-semibold text-ink-primary">{title}</p>
        {description && <p className="text-xs text-ink-secondary leading-relaxed">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
