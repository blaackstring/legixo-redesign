import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, containerClassName, label, hint, error, leftIcon, rightElement, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 flex items-center text-ink-muted">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'h-9 w-full rounded-md border bg-surface px-3 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150',
              'hover:border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error ? 'border-rose-status focus:border-rose-status' : 'border-subtle',
              leftIcon && 'pl-9',
              rightElement && 'pr-9',
              className
            )}
            aria-invalid={error ? true : undefined}
            {...props}
          />
          {rightElement && (
            <span className="absolute right-2.5 flex items-center text-ink-muted">{rightElement}</span>
          )}
        </div>
        {error ? (
          <span className="text-xs text-rose-status">{error}</span>
        ) : hint ? (
          <span className="text-xs text-ink-muted">{hint}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, containerClassName, label, hint, error, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            'min-h-[84px] w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150',
            'hover:border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]',
            'disabled:cursor-not-allowed disabled:opacity-50 resize-y',
            error ? 'border-rose-status focus:border-rose-status' : 'border-subtle',
            className
          )}
          aria-invalid={error ? true : undefined}
          {...props}
        />
        {error ? (
          <span className="text-xs text-rose-status">{error}</span>
        ) : hint ? (
          <span className="text-xs text-ink-muted">{hint}</span>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
