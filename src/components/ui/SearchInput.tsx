import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  shortcut?: string;
  containerClassName?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, containerClassName, value, onChange, shortcut, placeholder = 'Search…', ...props }, ref) => {
    return (
      <div className={cn('relative flex items-center', containerClassName)}>
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'h-9 w-full rounded-md border border-subtle bg-surface pl-9 pr-8 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150',
            'hover:border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]',
            '[&::-webkit-search-cancel-button]:hidden',
            shortcut && !value && 'pr-14',
            className
          )}
          {...props}
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-2 rounded p-0.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : shortcut ? (
          <kbd className="pointer-events-none absolute right-2 rounded border border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
            {shortcut}
          </kbd>
        ) : null}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
