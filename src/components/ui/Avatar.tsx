import { cn, getInitials } from '@/lib/utils';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';
export type AvatarTone = 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';

export interface AvatarProps {
  name: string;
  initials?: string;
  src?: string;
  size?: AvatarSize;
  tone?: AvatarTone;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

const toneClasses: Record<AvatarTone, string> = {
  blue: 'bg-accent-soft text-accent',
  emerald: 'bg-emerald-soft text-emerald-status',
  amber: 'bg-amber-soft text-amber-status',
  rose: 'bg-rose-soft text-rose-status',
  indigo: 'bg-indigo-soft text-indigo-status',
  slate: 'bg-surface-subtle text-ink-secondary border border-subtle',
};

const tones: AvatarTone[] = ['blue', 'emerald', 'indigo', 'amber', 'rose', 'slate'];

function pickTone(name: string): AvatarTone {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % tones.length;
  }
  return tones[Math.abs(hash) % tones.length];
}

export function Avatar({ name, initials, src, size = 'md', tone, className }: AvatarProps) {
  const resolvedTone = tone ?? pickTone(name);
  const label = initials ?? getInitials(name);

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'inline-flex shrink-0 rounded-full object-cover border border-subtle',
          sizeClasses[size],
          className
        )}
      />
    );
  }

  return (
    <span
      title={name}
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
        sizeClasses[size],
        toneClasses[resolvedTone],
        className
      )}
    >
      {label}
    </span>
  );
}

export interface AvatarGroupProps {
  items: Array<{ name: string; initials?: string; tone?: AvatarTone }>;
  max?: number;
  size?: AvatarSize;
  className?: string;
}

export function AvatarGroup({ items, max = 3, size = 'sm', className }: AvatarGroupProps) {
  const visible = items.slice(0, max);
  const overflow = items.length - visible.length;

  return (
    <div className={cn('inline-flex items-center -space-x-1.5', className)}>
      {visible.map((item, idx) => (
        <Avatar
          key={`${item.name}-${idx}`}
          name={item.name}
          initials={item.initials}
          tone={item.tone}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-surface-subtle font-medium text-ink-secondary ring-2 ring-surface tabular-nums',
            sizeClasses[size]
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
