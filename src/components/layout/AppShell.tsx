import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppState } from '@/context/AppStateContext';
import { pageTransitionVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette, type CommandPaletteItem } from './CommandPalette';
import type { AskAIPromptSeed } from './AskAIDrawer';
import { ToastContainer } from './ToastContainer';
import type { NotificationItem } from './NotificationsPopover';

export interface AppShellProps {
  children: React.ReactNode;
  notifications?: NotificationItem[];
  commandItems?: CommandPaletteItem[];
  aiPromptSeeds?: AskAIPromptSeed[];
  causeListTodayCount?: number;
  openTasksCount?: number;
}

export function AppShell({
  children,
  notifications,
  commandItems,
  causeListTodayCount,
  openTasksCount,
}: AppShellProps) {
  const { activeRoute, selectedMatterId, sidebarCollapsed } = useAppState();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeRoute, selectedMatterId]);

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex">
      <Sidebar
        causeListTodayCount={causeListTodayCount}
        openTasksCount={openTasksCount}
      />

      <div
        className={cn(
          'flex min-h-screen flex-1 flex-col min-w-0 transition-[padding-left] duration-200 ease-out',
          sidebarCollapsed ? 'lg:pl-sidebar-collapsed' : 'lg:pl-sidebar'
        )}
      >
        <TopBar notifications={notifications} />

        <main className="flex-1 min-w-0 px-5 py-7 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="mx-auto w-full max-w-[1480px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedMatterId ? `matter-${selectedMatterId}` : activeRoute}
                variants={pageTransitionVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <CommandPalette extraItems={commandItems} />
      <ToastContainer />
    </div>
  );
}
