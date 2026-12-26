import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Monitor, Moon, Settings, Sun, Scale } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { useAppState } from '@/context/AppStateContext';
import { useTheme } from '@/context/ThemeContext';
import { popoverVariants } from '@/lib/motion';

export function UserMenu() {
  const { navigate, toast } = useAppState();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Account menu"
        className="inline-flex h-8 items-center gap-2 rounded-md border border-transparent px-1.5 hover:bg-surface-subtle hover:border-subtle transition-colors"
      >
        <Avatar name="Vikramaditya Deshmukh" initials="VD" size="xs" tone="slate" />
        <span className="hidden xl:flex flex-col items-start leading-none">
          <span className="text-xs font-medium text-ink-primary">V. Deshmukh</span>
          <span className="text-[10px] text-ink-muted">Senior Partner</span>
        </span>
        <ChevronDown className="hidden xl:block h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={popoverVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="menu"
            className="absolute right-0 mt-2 z-popover w-60 rounded-xl border border-subtle bg-surface shadow-popover overflow-hidden"
          >
            <div className="px-3.5 py-3 border-b border-subtle">
              <p className="text-xs font-semibold text-ink-primary">Adv. Vikramaditya Deshmukh</p>
              <p className="text-[11px] text-ink-muted mt-0.5">Legixo Chambers · Delhi</p>
              <p className="code-id text-[10px] text-ink-muted mt-1">D/482/2006 · Bar Council</p>
            </div>

            <div className="p-1.5 border-b border-subtle">
              <p className="px-2 py-1 text-[10px] font-medium text-ink-muted">Appearance</p>
              <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTheme(item.id)}
                      className={
                        active
                          ? 'flex flex-col items-center gap-1 rounded-md bg-accent-soft py-1.5 text-[10px] font-medium text-accent'
                          : 'flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium text-ink-secondary hover:bg-surface-subtle'
                      }
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate('settings');
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Chamber Settings
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  toast({
                    title: 'Demo Mode Active',
                    description: 'All matters, CNRs, and alerts use synthetic sample data.',
                    variant: 'info',
                  });
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors"
              >
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                eCourts Demo Status
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
