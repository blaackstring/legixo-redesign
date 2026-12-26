import React from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'accent' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'outline';
export type BadgeSize = 'xs' | 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  mono?: boolean;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-surface-subtle text-ink-secondary border border-subtle',
  accent: 'bg-accent-soft text-accent border border-transparent',
  emerald: 'bg-emerald-soft text-emerald-status border border-transparent',
  amber: 'bg-amber-soft text-amber-status border border-transparent',
  rose: 'bg-rose-soft text-rose-status border border-transparent',
  indigo: 'bg-indigo-soft text-indigo-status border border-transparent',
  outline: 'bg-transparent text-ink-secondary border border-strong',
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: 'bg-ink-muted',
  accent: 'bg-accent',
  emerald: 'bg-emerald-status',
  amber: 'bg-amber-status',
  rose: 'bg-rose-status',
  indigo: 'bg-indigo-status',
  outline: 'bg-ink-muted',
};

const sizeClasses: Record<BadgeSize, string> = {
  xs: 'px-1.5 py-0.5 text-[10px] leading-tight gap-1',
  sm: 'px-2 py-0.5 text-[11px] leading-4 gap-1.5',
  md: 'px-2.5 py-1 text-xs leading-4 gap-1.5',
};

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, tone = 'neutral', size = 'sm', dot = false, pulse = false, mono = false, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center whitespace-nowrap rounded-full font-medium tabular-nums shrink-0',
          toneClasses[tone],
          sizeClasses[size],
          mono && 'font-mono tracking-tight',
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full shrink-0',
              dotClasses[tone],
              pulse && 'animate-live-pulse'
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
