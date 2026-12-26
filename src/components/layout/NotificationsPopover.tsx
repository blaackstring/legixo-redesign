import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckSquare,
  FileText,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { useAppState, type RouteId } from '@/context/AppStateContext';
import { popoverVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface NotificationItem {
  id: string;
  category: 'cause_list' | 'display_board' | 'task' | 'order' | 'ai' | 'system';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  route?: RouteId;
  matterId?: string;
}

const FALLBACK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'ntf-1',
    category: 'display_board',
    title: 'Yellow Alert · Court Hall 4, Delhi HC',
    description: 'Item 18 (W.P.(C) 4821/2025) is 2 matters away from current serial #16.',
    timestamp: '4m ago',
    read: false,
    route: 'display-board',
  },
  {
    id: 'ntf-2',
    category: 'cause_list',
    title: 'Supplementary List Published',
    description: 'Bombay HC issued Supplementary List II for 26 Dec 2026 (1 matter tagged).',
    timestamp: '28m ago',
    read: false,
    route: 'cause-list',
  },
  {
    id: 'ntf-3',
    category: 'order',
    title: 'Order PDF Uploaded',
    description: 'NCLT Mumbai daily order saved to CP(IB) 642/2025 case bundle.',
    timestamp: '1h ago',
    read: false,
    route: 'documents',
  },
  {
    id: 'ntf-4',
    category: 'task',
    title: 'Rejoinder Draft Due Tomorrow',
    description: 'Meera Nair flagged Section 34 ARB.P. 189/2025 rejoinder for review.',
    timestamp: '3h ago',
    read: true,
    route: 'tasks',
  },
  {
    id: 'ntf-5',
    category: 'ai',
    title: 'AI Draft Ready · Section 21 Notice',
    description: 'Arbitration invocation notice drafted for Deccan Grid Energy LLP.',
    timestamp: '5h ago',
    read: true,
    route: 'ai-drafting',
  },
];

const CATEGORY_ICON = {
  cause_list: { icon: ListChecks, tone: 'bg-accent-soft text-accent' },
  display_board: { icon: AlertTriangle, tone: 'bg-amber-soft text-amber-status' },
  task: { icon: CheckSquare, tone: 'bg-indigo-soft text-indigo-status' },
  order: { icon: FileText, tone: 'bg-emerald-soft text-emerald-status' },
  ai: { icon: Sparkles, tone: 'bg-indigo-soft text-indigo-status' },
  system: { icon: Bell, tone: 'bg-surface-subtle text-ink-secondary' },
};

export interface NotificationsPopoverProps {
  items?: NotificationItem[];
}

export function NotificationsPopover({ items }: NotificationsPopoverProps) {
  const { navigate, openMatterDrawer } = useAppState();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    items && items.length > 0 ? items : FALLBACK_NOTIFICATIONS
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (items && items.length > 0) {
      setNotifications(items);
    }
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSelect = (item: NotificationItem) => {
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    setOpen(false);
    if (item.matterId) {
      openMatterDrawer(item.matterId);
    } else if (item.route) {
      navigate(item.route);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#BE123C] px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={popoverVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="region"
            aria-label="Notifications"
            className="absolute right-0 mt-2 z-popover w-[340px] max-w-[92vw] overflow-hidden rounded-xl border border-subtle bg-surface shadow-popover"
          >
            <div className="flex items-center justify-between border-b border-subtle px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-primary">Alerts</h3>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline disabled:opacity-40 disabled:no-underline"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            </div>

            <div className="flex items-center gap-1 border-b border-subtle px-3 py-1.5 bg-surface-subtle/50">
              {(['all', 'unread'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={cn(
                    'rounded px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                    filter === tab
                      ? 'bg-surface text-ink-primary border border-subtle'
                      : 'text-ink-muted hover:text-ink-primary border border-transparent'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="max-h-[340px] overflow-y-auto divide-y divide-subtle">
              {visible.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-ink-muted">
                  You are all caught up on court alerts.
                </div>
              ) : (
                visible.map((item) => {
                  const meta = CATEGORY_ICON[item.category] ?? CATEGORY_ICON.system;
                  const Icon = meta.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle/70',
                        !item.read && 'bg-accent-soft/25'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                          meta.tone
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-ink-primary">
                            {item.title}
                          </span>
                          {!item.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-secondary leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                        <span className="mt-1 block text-[10px] text-ink-muted tabular-nums">
                          {item.timestamp}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
