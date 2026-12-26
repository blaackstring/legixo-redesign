import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppState, type ToastVariant } from '@/context/AppStateContext';
import { toastVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

const VARIANT_META: Record<ToastVariant, { icon: typeof Info; color: string }> = {
  success: { icon: CheckCircle2, color: 'text-emerald-status' },
  info: { icon: Info, color: 'text-accent' },
  warning: { icon: AlertTriangle, color: 'text-amber-status' },
  error: { icon: AlertCircle, color: 'text-rose-status' },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useAppState();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-4 right-4 z-toast flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const meta = VARIANT_META[item.variant];
          const Icon = meta.icon;
          return (
            <motion.div
              key={item.id}
              layout
              variants={toastVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              role="status"
              className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-subtle bg-surface-elevated p-3 shadow-popover"
            >
              <Icon className={cn('h-4 w-4 shrink-0 mt-0.5', meta.color)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink-primary">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-[11px] text-ink-secondary leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
