import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Briefcase, FilePlus2, Gavel, Sparkles } from 'lucide-react';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppStateProvider, useAppState, type RouteId } from '@/context/AppStateContext';
import { AppShell } from '@/components/layout/AppShell';
import type { NotificationItem } from '@/components/layout/NotificationsPopover';
import type { CommandPaletteItem } from '@/components/layout/CommandPalette';
import type { AskAIPromptSeed } from '@/components/layout/AskAIDrawer';
import type { Matter } from '@/types/legal';
import {
  AI_CONVERSATIONS,
  CAUSE_LIST_TODAY,
  MATTERS,
  NOTIFICATIONS,
  TASKS,
} from '@/data';
import { DashboardView } from '@/modules/dashboard';
import { CalendarView } from '@/modules/calendar';
import { TasksView } from '@/modules/tasks';
import { CauseListView } from '@/modules/cause-list';
import { DisplayBoardView } from '@/modules/display-board';
import { LitigationsView, MatterDetailPage } from '@/modules/litigations';
import { ClientsView } from '@/modules/clients';
import { DocumentsView } from '@/modules/documents';
import { CasePointsView } from '@/modules/case-points';
import { HearingsScheduleView, HearingWorkspaceView } from '@/modules/hearings';
import { AIDraftingView } from '@/modules/ai-drafting';
import { AskAIPage } from '@/modules/ai-assistant';
import { HomePage } from '@/modules/landing';
import { SettingsView } from '@/modules/settings';

function LegixoRoot() {
  const { navigate } = useAppState();
  const [viewMode, setViewMode] = useState<'home' | 'app'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard')
      ? 'app'
      : 'home'
  );

  const enterWorkspace = useCallback(
    (route: RouteId = 'dashboard') => {
      navigate(route);
      setViewMode('app');
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/dashboard')) {
        window.history.pushState({}, '', '/dashboard');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [navigate]
  );

  const goHome = useCallback(() => {
    setViewMode('home');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setViewMode(window.location.pathname.startsWith('/dashboard') ? 'app' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (viewMode === 'home') {
    return <HomePage onEnterWorkspace={enterWorkspace} />;
  }

  return <LegixoWorkspace onGoHome={goHome} />;
}

function LegixoWorkspace({ onGoHome }: { onGoHome: () => void }) {
  const { activeRoute, selectedMatterId, closeMatterDrawer, openMatterDrawer, openAskAI, navigate } =
    useAppState();
  const [extraMatters, setExtraMatters] = useState<Matter[]>([]);

  const handleImportMatter = useCallback((matter: Matter) => {
    setExtraMatters((prev) => (prev.some((m) => m.id === matter.id) ? prev : [matter, ...prev]));
  }, []);

  const allMatters = useMemo(() => [...extraMatters, ...MATTERS], [extraMatters]);

  const mappedNotifications: NotificationItem[] = useMemo(
    () =>
      NOTIFICATIONS.map((n) => ({
        id: n.id,
        category: n.category,
        title: n.title,
        description: n.body,
        timestamp: n.relativeTime,
        read: n.read,
        route: n.route as RouteId | undefined,
        matterId: n.matterId,
      })),
    []
  );

  const aiPromptSeeds: AskAIPromptSeed[] = useMemo(
    () =>
      AI_CONVERSATIONS.map((c) => ({
        id: c.id,
        prompt: c.prompt,
        answer: c.response,
        citations: c.citations.map((cit) =>
          cit.reference ? `${cit.label} (${cit.reference})` : cit.label
        ),
      })),
    []
  );

  const openTasksCount = useMemo(
    () => TASKS.filter((t) => t.status !== 'done').length,
    []
  );

  const commandItems: CommandPaletteItem[] = useMemo(() => {
    const quickActions: CommandPaletteItem[] = [
      {
        id: 'qa-home',
        label: 'Go to Homepage (/)',
        description: 'View the Legixo interactive platform overview',
        group: 'Quick Actions',
        keywords: 'home landing overview platform',
        icon: <Briefcase className="h-4 w-4 text-ink-muted" />,
        onSelect: () => onGoHome(),
      },
      {
        id: 'qa-ask-ai',
        label: 'Ask Legixo AI',
        description: 'Open contextual legal research & matter Q&A drawer',
        group: 'Quick Actions',
        keywords: 'ai assistant legalgpt research citation',
        icon: <Sparkles className="h-4 w-4 text-indigo-status" />,
        onSelect: () => openAskAI(),
      },
      {
        id: 'qa-new-draft',
        label: 'Start New AI Draft',
        description: 'Vakalatnama, Sec. 138 Notice, Bail Application, Synopsis',
        group: 'Quick Actions',
        keywords: 'draft pleading notice vakalatnama bail',
        icon: <FilePlus2 className="h-4 w-4 text-accent" />,
        onSelect: () => navigate('ai-drafting'),
      },
      {
        id: 'qa-display-board',
        label: 'Check Live Display Board',
        description: 'Track courtroom serial numbers & Yellow Alerts',
        group: 'Quick Actions',
        keywords: 'board live item yellow alert courtroom',
        icon: <Gavel className="h-4 w-4 text-amber-status" />,
        onSelect: () => navigate('display-board'),
      },
    ];

    const matterItems: CommandPaletteItem[] = allMatters.slice(0, 12).map((m) => ({
      id: `mat-${m.id}`,
      label: m.title,
      description: `${m.filingNumber} · ${m.court}`,
      group: 'Matters',
      keywords: `${m.cnr} ${m.filingNumber} ${m.court} ${m.practiceArea} ${m.id}`,
      icon: <Briefcase className="h-4 w-4 text-ink-muted" />,
      onSelect: () => openMatterDrawer(m.id),
    }));

    return [...quickActions, ...matterItems];
  }, [allMatters, navigate, onGoHome, openAskAI, openMatterDrawer]);

  const renderActiveView = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'cause-list':
        return <CauseListView />;
      case 'display-board':
        return <DisplayBoardView />;
      case 'litigations':
        return (
          <LitigationsView
            extraMatters={extraMatters}
            onImportMatter={handleImportMatter}
          />
        );
      case 'clients':
        return <ClientsView />;
      case 'documents':
        return <DocumentsView />;
      case 'case-points':
        return <CasePointsView />;
      case 'hearings-schedule':
        return <HearingsScheduleView />;
      case 'hearings-workspace':
        return <HearingWorkspaceView />;
      case 'ai-drafting':
        return <AIDraftingView />;
      case 'ask-ai':
        return <AskAIPage />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AppShell
      notifications={mappedNotifications}
      commandItems={commandItems}
      aiPromptSeeds={aiPromptSeeds}
      causeListTodayCount={CAUSE_LIST_TODAY.length}
      openTasksCount={openTasksCount}
    >
      {selectedMatterId ? (
        <MatterDetailPage
          matterId={selectedMatterId}
          onBack={closeMatterDrawer}
          extraMatters={extraMatters}
        />
      ) : (
        renderActiveView()
      )}
    </AppShell>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AppStateProvider>
          <LegixoRoot />
        </AppStateProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
