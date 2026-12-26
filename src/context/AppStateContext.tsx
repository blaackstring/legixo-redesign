import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type RouteId =
  | 'dashboard'
  | 'calendar'
  | 'tasks'
  | 'cause-list'
  | 'display-board'
  | 'litigations'
  | 'clients'
  | 'documents'
  | 'case-points'
  | 'hearings-schedule'
  | 'hearings-workspace'
  | 'ai-drafting'
  | 'ask-ai'
  | 'settings';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration?: number;
}

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

export interface RouteMeta {
  id: RouteId;
  label: string;
  group?: string;
  description: string;
}

export const ROUTE_META: Record<RouteId, RouteMeta> = {
  dashboard: {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Chambers overview, daily listings & portfolio analytics',
  },
  calendar: {
    id: 'calendar',
    label: 'Calendar',
    description: 'Hearings, filing deadlines, conferences & expected orders',
  },
  tasks: {
    id: 'tasks',
    label: 'Tasks',
    description: 'Kanban workflow & litigation task tracker',
  },
  'cause-list': {
    id: 'cause-list',
    label: 'Cause List',
    description: 'Daily & supplementary court listings with alert indicators',
  },
  'display-board': {
    id: 'display-board',
    label: 'Display Board',
    description: 'Live courtroom bench status & item proximity alerts',
  },
  litigations: {
    id: 'litigations',
    label: 'Litigations',
    group: 'My Case',
    description: 'Active, reserved & disposed litigation portfolio',
  },
  clients: {
    id: 'clients',
    label: 'Clients',
    group: 'My Case',
    description: 'Corporate & individual retainers and portal access',
  },
  documents: {
    id: 'documents',
    label: 'Documents',
    group: 'My Case',
    description: 'Structured legal document vault & case bundles',
  },
  'case-points': {
    id: 'case-points',
    label: 'Case Points',
    group: 'My Case',
    description: 'Factual assertions, arguments, precedents & relief sought',
  },
  'hearings-schedule': {
    id: 'hearings-schedule',
    label: 'Schedule',
    group: 'Hearings',
    description: 'Upcoming and past court hearings with orders',
  },
  'hearings-workspace': {
    id: 'hearings-workspace',
    label: 'Hearing Workspace',
    group: 'Hearings',
    description: 'Counsel rosters, brief summaries & preparation checklists',
  },
  'ai-drafting': {
    id: 'ai-drafting',
    label: 'AI Drafting',
    description: 'Draft pleadings, notices, synopses & Vakalatnamas',
  },
  'ask-ai': {
    id: 'ask-ai',
    label: 'Ask AI',
    description: 'Matter-grounded legal research & argument synthesis',
  },
  settings: {
    id: 'settings',
    label: 'Settings',
    description: 'Appearance, court alerts & chamber profile',
  },
};

export interface AskAIContext {
  matterId?: string | null;
  matterTitle?: string | null;
  initialPrompt?: string | null;
}

interface AppStateContextValue {
  activeRoute: RouteId;
  setActiveRoute: (route: RouteId) => void;
  navigate: (route: RouteId) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;

  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  askAIOpen: boolean;
  askAIContext: AskAIContext;
  openAskAI: (context?: AskAIContext) => void;
  closeAskAI: () => void;
  toggleAskAI: () => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;

  selectedMatterId: string | null;
  openMatterDrawer: (matterId: string) => void;
  closeMatterDrawer: () => void;

  toasts: ToastItem[];
  addToast: (toast: ToastInput) => string;
  toast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const SIDEBAR_KEY = 'legixo-sidebar-collapsed';

function readSidebarState(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AppStateProvider({
  children,
  initialRoute = 'dashboard',
}: {
  children: React.ReactNode;
  initialRoute?: RouteId;
}) {
  const [activeRoute, setActiveRouteState] = useState<RouteId>(initialRoute);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(readSidebarState);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [askAIOpen, setAskAIOpen] = useState(false);
  const [askAIContext, setAskAIContext] = useState<AskAIContext>({});
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [selectedMatterId, setSelectedMatterId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const setActiveRoute = useCallback((route: RouteId) => {
    setActiveRouteState(route);
    setSelectedMatterId(null);
    setMobileMenuOpen(false);
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(collapsed));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  const openAskAI = useCallback((context?: AskAIContext) => {
    if (context) {
      setAskAIContext(context);
    }
    setActiveRouteState('ask-ai');
    setSelectedMatterId(null);
    setMobileMenuOpen(false);
    setAskAIOpen(false);
  }, []);

  const closeAskAI = useCallback(() => {
    setAskAIOpen(false);
  }, []);

  const toggleAskAI = useCallback(() => {
    setActiveRouteState('ask-ai');
    setSelectedMatterId(null);
    setMobileMenuOpen(false);
    setAskAIOpen(false);
  }, []);

  const toggleCommandPalette = useCallback(() => {
    setCommandPaletteOpen((prev) => !prev);
  }, []);

  const openMatterDrawer = useCallback((matterId: string) => {
    setSelectedMatterId(matterId);
  }, []);

  const closeMatterDrawer = useCallback(() => {
    setSelectedMatterId(null);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (input: ToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = input.duration ?? 3800;
      const item: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? 'info',
        duration,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      if (duration > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  // Global keyboard shortcut: Cmd/Ctrl + K for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAskAIOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      activeRoute,
      setActiveRoute,
      navigate: setActiveRoute,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      setMobileMenuOpen,
      askAIOpen,
      askAIContext,
      openAskAI,
      closeAskAI,
      toggleAskAI,
      commandPaletteOpen,
      setCommandPaletteOpen,
      toggleCommandPalette,
      selectedMatterId,
      openMatterDrawer,
      closeMatterDrawer,
      toasts,
      addToast,
      toast: addToast,
      dismissToast,
    }),
    [
      activeRoute,
      setActiveRoute,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      askAIOpen,
      askAIContext,
      openAskAI,
      closeAskAI,
      toggleAskAI,
      commandPaletteOpen,
      toggleCommandPalette,
      selectedMatterId,
      openMatterDrawer,
      closeMatterDrawer,
      toasts,
      addToast,
      dismissToast,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return ctx;
}
