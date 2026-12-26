import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderKanban,
  Gavel,
  LayoutDashboard,
  ListChecks,
  MonitorPlay,
  Scale,
  Settings,
  Sparkles,
  Users,
  Lightbulb,
  CalendarClock,
  X,
} from 'lucide-react';
import { useAppState, type RouteId } from '@/context/AppStateContext';
import { accordionVariants, drawerBackdropVariants, drawerLeftPanelVariants, SPRING_SNAPPY } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { LegixoLogo } from './LegixoLogo';

interface NavLeafItem {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  liveDot?: boolean;
}

interface NavGroupItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children: NavLeafItem[];
}

type NavEntry = NavLeafItem | NavGroupItem;

function isGroup(entry: NavEntry): entry is NavGroupItem {
  return 'children' in entry;
}

const PRIMARY_NAV: NavEntry[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: 6 },
  { id: 'cause-list', label: 'Cause List', icon: ListChecks, badge: 4 },
  { id: 'display-board', label: 'Display Board', icon: MonitorPlay, liveDot: true },
  {
    id: 'my-case',
    label: 'My Case',
    icon: Briefcase,
    children: [
      { id: 'litigations', label: 'Litigations', icon: Scale },
      { id: 'clients', label: 'Clients', icon: Users },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'case-points', label: 'Case Points', icon: Lightbulb },
    ],
  },
  {
    id: 'hearings',
    label: 'Hearings',
    icon: Gavel,
    children: [
      { id: 'hearings-schedule', label: 'Schedule', icon: CalendarClock },
      { id: 'hearings-workspace', label: 'Hearing Workspace', icon: FolderKanban },
    ],
  },
  { id: 'ai-drafting', label: 'AI Drafting', icon: Sparkles },
];

export interface SidebarProps {
  causeListTodayCount?: number;
  openTasksCount?: number;
}

function SidebarContent({
  collapsed,
  mobile = false,
  causeListTodayCount,
  openTasksCount,
}: {
  collapsed: boolean;
  mobile?: boolean;
  causeListTodayCount?: number;
  openTasksCount?: number;
}) {
  const { activeRoute, navigate, toggleSidebar, setMobileMenuOpen } = useAppState();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'my-case': true,
    hearings: true,
  });

  const toggleGroup = (groupId: string) => {
    setExpanded((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const resolveBadge = (item: NavLeafItem): string | number | undefined => {
    if (item.id === 'cause-list' && typeof causeListTodayCount === 'number') {
      return causeListTodayCount;
    }
    if (item.id === 'tasks' && typeof openTasksCount === 'number') {
      return openTasksCount;
    }
    return item.badge;
  };

  const renderLeaf = (item: NavLeafItem, nested = false) => {
    const Icon = item.icon;
    const active = activeRoute === item.id;
    const badge = resolveBadge(item);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => navigate(item.id)}
        title={collapsed ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex w-full items-center rounded-md text-[13px] font-medium transition-colors duration-150 select-none',
          collapsed ? 'h-9 justify-center px-0' : nested ? 'h-8 pl-9 pr-2.5 gap-2.5' : 'h-9 px-2.5 gap-2.5',
          active
            ? 'text-ink-primary'
            : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
        )}
      >
        {active && (
          <motion.span
            layoutId={mobile ? 'sidebar-active-pill-mobile' : 'sidebar-active-pill'}
            transition={SPRING_SNAPPY}
            className="absolute inset-0 rounded-md bg-surface-hover border border-strong shadow-subtle"
            aria-hidden="true"
          />
        )}
        <Icon
          className={cn(
            'relative z-10 h-4 w-4 shrink-0',
            active ? 'text-ink-primary' : 'text-ink-muted'
          )}
          aria-hidden="true"
        />
        {!collapsed && (
          <>
            <span className="relative z-10 truncate flex-1 text-left">{item.label}</span>
            {item.liveDot && (
              <span
                className="relative z-10 h-2 w-2 rounded-full bg-emerald-status animate-live-pulse shrink-0"
                aria-label="Live"
              />
            )}
            {typeof badge !== 'undefined' && (
              <span
                className={cn(
                  'relative z-10 rounded-md px-1.5 py-0.5 text-[10px] leading-none font-medium tabular-nums shrink-0',
                  active ? 'bg-surface-subtle text-ink-primary border border-subtle' : 'text-ink-muted'
                )}
              >
                {badge}
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-ink-primary">
      {/* Header / Brand */}
      <div
        className={cn(
          'flex h-topbar items-center border-b border-subtle shrink-0',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center focus-visible:outline-none rounded-md"
          aria-label="Legixo Dashboard"
        >
          <LegixoLogo collapsed={collapsed} />
        </button>

        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Primary Nav */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {PRIMARY_NAV.map((entry) => {
          if (!isGroup(entry)) {
            return renderLeaf(entry);
          }

          const GroupIcon = entry.icon;
          const isOpen = !!expanded[entry.id];
          const hasActiveChild = entry.children.some((c) => c.id === activeRoute);

          if (collapsed) {
            return (
              <div key={entry.id} className="py-1 my-1 border-y border-subtle/60 space-y-0.5">
                {entry.children.map((child) => renderLeaf(child, false))}
              </div>
            );
          }

          return (
            <div key={entry.id} className="pt-1.5">
              <button
                type="button"
                onClick={() => toggleGroup(entry.id)}
                aria-expanded={isOpen}
                className={cn(
                  'flex w-full items-center h-8 px-2.5 gap-2.5 rounded-md text-[13px] font-medium transition-colors duration-150 select-none',
                  hasActiveChild
                    ? 'text-ink-primary'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                )}
              >
                <GroupIcon
                  className={cn('h-4 w-4 shrink-0', hasActiveChild ? 'text-accent' : 'text-ink-muted')}
                  aria-hidden="true"
                />
                <span className="flex-1 text-left truncate">{entry.label}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
                    isOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    variants={accordionVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="overflow-hidden mt-0.5 space-y-0.5"
                  >
                    {entry.children.map((child) => renderLeaf(child, true))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      {/* Bottom Controls */}
      <div className="border-t border-subtle p-2.5 space-y-1 shrink-0">
        {renderLeaf({ id: 'settings', label: 'Settings', icon: Settings })}

        {!mobile && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full items-center h-8 rounded-md text-xs font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors',
              collapsed ? 'justify-center px-0' : 'px-2.5 gap-2'
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Collapse rail</span>
              </>
            )}
          </button>
        )}

        {!collapsed && (
          <div className="mt-1.5 rounded-md border border-subtle bg-surface-subtle/60 px-2.5 py-2">
            <p className="text-[11px] font-medium text-ink-secondary leading-tight truncate">
              Legixo Chambers
            </p>
            <p className="text-[10px] text-ink-muted leading-tight mt-0.5">
              Demo Workspace · Synthetic Data
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ causeListTodayCount, openTasksCount }: SidebarProps) {
  const { sidebarCollapsed, mobileMenuOpen, setMobileMenuOpen } = useAppState();

  return (
    <>
      {/* Desktop Rail */}
      <aside
        className={cn(
          'hidden lg:flex flex-col fixed inset-y-0 left-0 z-sidebar border-r border-subtle bg-sidebar transition-[width] duration-200 ease-out',
          sidebarCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar'
        )}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          causeListTodayCount={causeListTodayCount}
          openTasksCount={openTasksCount}
        />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-drawer flex lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              variants={drawerBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-scrim backdrop-blur-[4px]"
              aria-hidden="true"
            />
            <motion.aside
              variants={drawerLeftPanelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative z-10 h-full w-sidebar max-w-[82vw] border-r border-subtle bg-sidebar shadow-drawer"
            >
              <SidebarContent
                collapsed={false}
                mobile
                causeListTodayCount={causeListTodayCount}
                openTasksCount={openTasksCount}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
