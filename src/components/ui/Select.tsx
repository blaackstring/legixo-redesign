import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  options?: SelectOption[];
  placeholder?: string;
  error?: string;
  containerClassName?: string;
  children?: React.ReactNode;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, label, options, placeholder, error, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label htmlFor={selectId} className="text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'h-9 w-full appearance-none [-webkit-appearance:none] [-moz-appearance:none] rounded-md border bg-surface pl-3 pr-8 text-sm whitespace-nowrap text-ink-primary transition-colors duration-150 cursor-pointer',
              'hover:border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error ? 'border-rose-status' : 'border-subtle',
              className
            )}
            aria-invalid={error ? true : undefined}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
        </div>
        {error && <span className="text-xs text-rose-status">{error}</span>}
      </div>
    );
  }
);

Select.displayName = 'Select';
