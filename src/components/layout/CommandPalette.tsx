import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  CalendarDays,
  CheckSquare,
  CornerDownLeft,
  FileText,
  FolderKanban,
  Gavel,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  Monitor,
  MonitorPlay,
  Moon,
  Scale,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useAppState, type RouteId } from '@/context/AppStateContext';
import { useTheme } from '@/context/ThemeContext';
import { drawerBackdropVariants, modalVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  group: 'Navigation' | 'Quick Actions' | 'Matters' | 'Appearance' | string;
  keywords?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  extraItems?: CommandPaletteItem[];
}

const ROUTE_ICONS: Record<RouteId, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4" />,
  calendar: <CalendarDays className="h-4 w-4" />,
  tasks: <CheckSquare className="h-4 w-4" />,
  'cause-list': <ListChecks className="h-4 w-4" />,
  'display-board': <MonitorPlay className="h-4 w-4" />,
  litigations: <Scale className="h-4 w-4" />,
  clients: <Users className="h-4 w-4" />,
  documents: <FileText className="h-4 w-4" />,
  'case-points': <Lightbulb className="h-4 w-4" />,
  'hearings-schedule': <Gavel className="h-4 w-4" />,
  'hearings-workspace': <FolderKanban className="h-4 w-4" />,
  'ai-drafting': <Sparkles className="h-4 w-4" />,
  'ask-ai': <Sparkles className="h-4 w-4" />,
  settings: <Settings className="h-4 w-4" />,
};

export function CommandPalette({ extraItems = [] }: CommandPaletteProps) {
  const { commandPaletteOpen, setCommandPaletteOpen, navigate, openAskAI, toggleSidebar } = useAppState();
  const { setTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandPaletteItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setCommandPaletteOpen(false);
      fn();
    };

    const navItems: CommandPaletteItem[] = [
      { id: 'nav-dashboard', label: 'Dashboard', description: 'Chambers overview & analytics', group: 'Navigation', icon: ROUTE_ICONS.dashboard, onSelect: closeAnd(() => navigate('dashboard')) },
      { id: 'nav-cause-list', label: 'Cause List', description: 'Daily & supplementary listings', group: 'Navigation', icon: ROUTE_ICONS['cause-list'], onSelect: closeAnd(() => navigate('cause-list')) },
      { id: 'nav-display-board', label: 'Display Board', description: 'Live courtroom bench status', group: 'Navigation', icon: ROUTE_ICONS['display-board'], onSelect: closeAnd(() => navigate('display-board')) },
      { id: 'nav-calendar', label: 'Calendar', description: 'Hearings & deadlines schedule', group: 'Navigation', icon: ROUTE_ICONS.calendar, onSelect: closeAnd(() => navigate('calendar')) },
      { id: 'nav-tasks', label: 'Tasks', description: 'Kanban & list workflow board', group: 'Navigation', icon: ROUTE_ICONS.tasks, onSelect: closeAnd(() => navigate('tasks')) },
      { id: 'nav-litigations', label: 'Litigations', description: 'Active & disposed case portfolio', group: 'Navigation', icon: ROUTE_ICONS.litigations, keywords: 'cases matters cnr', onSelect: closeAnd(() => navigate('litigations')) },
      { id: 'nav-clients', label: 'Clients', description: 'Corporate & individual retainers', group: 'Navigation', icon: ROUTE_ICONS.clients, onSelect: closeAnd(() => navigate('clients')) },
      { id: 'nav-documents', label: 'Documents', description: 'Vault, orders & case bundles', group: 'Navigation', icon: ROUTE_ICONS.documents, onSelect: closeAnd(() => navigate('documents')) },
      { id: 'nav-case-points', label: 'Case Points', description: 'Facts, arguments & precedents', group: 'Navigation', icon: ROUTE_ICONS['case-points'], onSelect: closeAnd(() => navigate('case-points')) },
      { id: 'nav-hearings-schedule', label: 'Hearings Schedule', description: 'Upcoming & past court dates', group: 'Navigation', icon: ROUTE_ICONS['hearings-schedule'], onSelect: closeAnd(() => navigate('hearings-schedule')) },
      { id: 'nav-hearings-workspace', label: 'Hearing Workspace', description: 'Readiness scores & prep checklists', group: 'Navigation', icon: ROUTE_ICONS['hearings-workspace'], onSelect: closeAnd(() => navigate('hearings-workspace')) },
      { id: 'nav-ai-drafting', label: 'AI Drafting', description: 'Notices, pleadings & Vakalatnamas', group: 'Navigation', icon: ROUTE_ICONS['ai-drafting'], onSelect: closeAnd(() => navigate('ai-drafting')) },
      { id: 'nav-settings', label: 'Settings', description: 'Theme, alerts & chamber profile', group: 'Navigation', icon: ROUTE_ICONS.settings, onSelect: closeAnd(() => navigate('settings')) },
    ];

    const quickItems: CommandPaletteItem[] = [
      { id: 'act-ask-ai', label: 'Ask AI Legal Assistant', description: 'Open contextual Q&A drawer (⌘J)', group: 'Quick Actions', icon: <Sparkles className="h-4 w-4" />, onSelect: closeAnd(() => openAskAI()) },
      { id: 'act-sidebar', label: 'Toggle Sidebar Rail', description: 'Expand or collapse navigation', group: 'Quick Actions', icon: <Briefcase className="h-4 w-4" />, onSelect: closeAnd(toggleSidebar) },
    ];

    const themeItems: CommandPaletteItem[] = [
      { id: 'theme-light', label: 'Switch to Light (Daylight Chambers)', group: 'Appearance', icon: <Sun className="h-4 w-4" />, onSelect: closeAnd(() => setTheme('light')) },
      { id: 'theme-dark', label: 'Switch to Dark (Night Briefing)', group: 'Appearance', icon: <Moon className="h-4 w-4" />, onSelect: closeAnd(() => setTheme('dark')) },
      { id: 'theme-system', label: 'Sync Theme with System', group: 'Appearance', icon: <Monitor className="h-4 w-4" />, onSelect: closeAnd(() => setTheme('system')) },
    ];

    return [
      ...extraItems.map((item) => ({
        ...item,
        onSelect: () => {
          setCommandPaletteOpen(false);
          item.onSelect();
        },
      })),
      ...quickItems,
      ...navItems,
      ...themeItems,
    ];
  }, [extraItems, navigate, openAskAI, setCommandPaletteOpen, setTheme, toggleSidebar]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      `${item.label} ${item.description ?? ''} ${item.group} ${item.keywords ?? ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandPaletteItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [commandPaletteOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandPaletteOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, filtered, activeIndex, setCommandPaletteOpen]);

  if (typeof document === 'undefined') return null;

  let flatCursor = -1;

  return createPortal(
    <AnimatePresence>
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 z-palette flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            variants={drawerBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-scrim backdrop-blur-[4px]"
            aria-hidden="true"
          />

          <motion.div
            variants={modalVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-subtle bg-surface shadow-popover"
          >
            <div className="flex items-center gap-3 border-b border-subtle px-4 h-12">
              <Search className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to screen, search matter or CNR, switch theme…"
                className="flex-1 bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              <kbd className="rounded border border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto py-2">
              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-ink-muted">
                  No matching commands or records for “{query}”.
                </div>
              ) : (
                grouped.map(([groupName, groupItems]) => (
                  <div key={groupName} className="px-2 pb-1.5">
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      {groupName}
                    </div>
                    {groupItems.map((item) => {
                      flatCursor += 1;
                      const idx = flatCursor;
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={item.onSelect}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                            active
                              ? 'bg-accent-soft text-ink-primary'
                              : 'text-ink-secondary hover:bg-surface-subtle'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                              active ? 'bg-surface text-accent' : 'bg-surface-subtle text-ink-muted'
                            )}
                          >
                            {item.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink-primary">
                              {item.label}
                            </p>
                            {item.description && (
                              <p className="truncate text-xs text-ink-muted">{item.description}</p>
                            )}
                          </div>
                          {active && (
                            <CornerDownLeft className="h-3.5 w-3.5 text-accent shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-subtle bg-surface-subtle/50 px-4 py-2 text-[11px] text-ink-muted">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
              </div>
              <span>⌘K Palette · ⌘J Ask AI</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
