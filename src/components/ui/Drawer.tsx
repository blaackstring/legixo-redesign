import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { drawerBackdropVariants, drawerLeftPanelVariants, drawerPanelVariants } from '@/lib/motion';

export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  side?: 'right' | 'left';
  size?: DrawerSize;
  className?: string;
  bodyClassName?: string;
  hideHeader?: boolean;
  children: React.ReactNode;
}

const sizeClasses: Record<DrawerSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
};

export function Drawer({
  open,
  onClose,
  title,
  description,
  headerActions,
  footer,
  side = 'right',
  size = 'md',
  className,
  bodyClassName,
  hideHeader = false,
  children,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-drawer flex" role="dialog" aria-modal="true">
          <motion.div
            variants={drawerBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-scrim backdrop-blur-[4px]"
            aria-hidden="true"
          />
          <motion.aside
            variants={side === 'right' ? drawerPanelVariants : drawerLeftPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              'relative z-10 flex h-full w-full flex-col bg-surface border-subtle shadow-drawer',
              side === 'right' ? 'ml-auto border-l' : 'mr-auto border-r',
              sizeClasses[size],
              className
            )}
          >
            {!hideHeader && (
              <div className="flex items-start justify-between gap-4 border-b border-subtle px-5 py-4 shrink-0">
                <div className="min-w-0 flex-1">
                  {title && (
                    <h2 className="text-base font-semibold text-ink-primary tracking-tight leading-snug truncate">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-0.5 text-xs text-ink-secondary leading-relaxed">{description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {headerActions}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close panel"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            <div className={cn('flex-1 overflow-y-auto px-5 py-4', bodyClassName)}>{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-subtle bg-surface-subtle/50 px-5 py-3.5 shrink-0">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
