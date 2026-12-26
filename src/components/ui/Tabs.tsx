import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { SPRING_SNAPPY } from '@/lib/motion';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'underline' | 'pill';
  layoutId?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'underline',
  layoutId,
  size = 'md',
  fullWidth = false,
  className,
}: TabsProps<T>) {
  const generatedId = React.useId();
  const indicatorId = layoutId ?? `tabs-${generatedId}`;

  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        className={cn(
          'inline-flex items-center rounded-lg border border-subtle bg-surface-subtle p-1 gap-0.5 overflow-x-auto scrollbar-none',
          fullWidth && 'w-full',
          className
        )}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={item.disabled}
              onClick={() => onChange(item.id)}
              className={cn(
                'relative inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-150 select-none',
                'disabled:opacity-45 disabled:pointer-events-none',
                size === 'sm' ? 'h-7 px-2.5 text-xs gap-1.5' : 'h-8 px-3 text-xs sm:text-sm gap-1.5',
                fullWidth && 'flex-1',
                active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
              )}
            >
              {active && (
                <motion.span
                  layoutId={indicatorId}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-md bg-surface border border-subtle shadow-subtle"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {item.icon}
                {item.label}
                {typeof item.count === 'number' && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums',
                      active ? 'bg-accent-soft text-accent' : 'bg-surface text-ink-muted'
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 border-b border-subtle overflow-x-auto scrollbar-none',
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative inline-flex items-center whitespace-nowrap font-medium transition-colors duration-150 select-none',
              'disabled:opacity-45 disabled:pointer-events-none',
              size === 'sm' ? 'px-2.5 pb-2.5 pt-1 text-xs gap-1.5' : 'px-3 pb-3 pt-1.5 text-sm gap-2',
              active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
            )}
          >
            {item.icon}
            {item.label}
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] leading-none font-medium tabular-nums',
                  active ? 'bg-accent-soft text-accent' : 'bg-surface-subtle text-ink-muted'
                )}
              >
                {item.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={indicatorId}
                transition={SPRING_SNAPPY}
                className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-accent"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
