import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export type KpiTone = 'default' | 'accent' | 'emerald' | 'amber' | 'rose' | 'indigo';

export interface KpiCardProps {
  label: string;
  value: number | string;
  suffix?: string;
  prefix?: string;
  subtitle?: string;
  delta?: string;
  deltaDirection?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  tone?: KpiTone;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  animate?: boolean;
}

const statusDotClasses: Partial<Record<KpiTone, string>> = {
  amber: 'bg-amber-status',
  rose: 'bg-rose-status',
  emerald: 'bg-emerald-status',
};

function useAnimatedNumber(target: number, enabled: boolean, duration = 450): number {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(enabled && !reduced ? 0 : target);
  const prevRef = useRef(0);

  useEffect(() => {
    if (!enabled || reduced) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }

    const startValue = prevRef.current;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = startValue + (target - startValue) * eased;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, enabled, duration, reduced]);

  return display;
}

export function KpiCard({
  label,
  value,
  suffix = '',
  prefix = '',
  subtitle,
  delta,
  deltaDirection = 'neutral',
  icon,
  tone = 'default',
  active = false,
  onClick,
  className,
  animate = true,
}: KpiCardProps) {
  const isNumeric = typeof value === 'number';
  const animated = useAnimatedNumber(isNumeric ? value : 0, isNumeric && animate);
  const formattedValue = isNumeric
    ? Number.isInteger(value)
      ? Math.round(animated).toLocaleString('en-IN')
      : animated.toFixed(1)
    : value;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group flex flex-col justify-between gap-4 rounded-xl border bg-surface p-5 sm:p-6 text-left shadow-subtle transition-colors duration-150',
        active ? 'border-accent bg-accent-soft/30' : 'border-subtle',
        onClick && 'cursor-pointer hover:border-strong hover:bg-surface-hover/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2 min-w-0">
          {statusDotClasses[tone] && (
            <span
              className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusDotClasses[tone])}
              aria-hidden="true"
            />
          )}
          <span className="text-[13px] font-medium text-ink-secondary leading-snug truncate">{label}</span>
        </div>
        {icon && (
          <span className="inline-flex h-4 w-4 items-center justify-center text-ink-muted transition-colors group-hover:text-ink-secondary shrink-0">
            {icon}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[30px] font-medium tracking-[-0.03em] text-ink-primary tabular-nums leading-none">
            {prefix}
            {formattedValue}
            {suffix}
          </span>
          {delta && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums',
                deltaDirection === 'up' && 'text-emerald-status',
                deltaDirection === 'down' && 'text-rose-status',
                deltaDirection === 'neutral' && 'text-ink-muted'
              )}
            >
              {deltaDirection === 'up' && <TrendingUp className="h-3 w-3" aria-hidden="true" />}
              {deltaDirection === 'down' && <TrendingDown className="h-3 w-3" aria-hidden="true" />}
              {delta}
            </span>
          )}
        </div>
        {subtitle && <span className="text-xs text-ink-muted leading-relaxed">{subtitle}</span>}
      </div>
    </Wrapper>
  );
}
