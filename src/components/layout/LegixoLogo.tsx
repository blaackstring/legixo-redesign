import { cn } from '@/lib/utils';

export interface LegixoLogoProps {
  collapsed?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function LegixoLogo({ collapsed = false, className, size = 'md' }: LegixoLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-lg bg-accent text-accent-foreground shrink-0',
          iconSize
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Geometric balanced chamber pillars forming an abstract L */}
          <rect x="5" y="4" width="3.5" height="16" rx="1" fill="currentColor" />
          <rect x="5" y="16.5" width="14" height="3.5" rx="1" fill="currentColor" />
          <rect x="12" y="4" width="7" height="3" rx="0.8" fill="currentColor" fillOpacity="0.92" />
          <rect x="12" y="9.5" width="4.5" height="2.6" rx="0.8" fill="currentColor" fillOpacity="0.65" />
        </svg>
      </span>
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.025em] text-ink-primary">
            Legixo
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.02em] text-ink-muted">
            Legal OS
          </span>
        </span>
      )}
    </span>
  );
}
