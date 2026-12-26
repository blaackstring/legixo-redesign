import { motion } from 'framer-motion';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';
import { SPRING_SNAPPY } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface ThemeSwitcherProps {
  compact?: boolean;
  showLabels?: boolean;
  layoutId?: string;
  className?: string;
}

const OPTIONS: Array<{ id: ThemePreference; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function ThemeSwitcher({
  compact = false,
  showLabels = !compact,
  layoutId = 'theme-switcher-pill',
  className,
}: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme mode"
      className={cn(
        'inline-flex items-center rounded-md border border-subtle bg-surface-subtle p-0.5 gap-0.5',
        className
      )}
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${option.label} theme`}
            title={`${option.label} theme`}
            onClick={() => setTheme(option.id)}
            className={cn(
              'relative inline-flex items-center justify-center rounded-[5px] text-xs font-medium transition-colors duration-150 select-none',
              compact ? 'h-7 w-7' : 'h-7 px-2.5 gap-1.5',
              active ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-[5px] bg-surface border border-subtle shadow-subtle"
                aria-hidden="true"
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {showLabels && <span className="relative z-10">{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
