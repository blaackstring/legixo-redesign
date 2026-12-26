import { ChevronRight, Menu, Search, Sparkles } from 'lucide-react';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { Button } from '@/components/ui/Button';
import { ROUTE_META, useAppState } from '@/context/AppStateContext';
import { NotificationsPopover, type NotificationItem } from './NotificationsPopover';
import { UserMenu } from './UserMenu';

export interface TopBarProps {
  notifications?: NotificationItem[];
}

export function TopBar({ notifications }: TopBarProps) {
  const { activeRoute, setMobileMenuOpen, setCommandPaletteOpen, openAskAI } = useAppState();
  const meta = ROUTE_META[activeRoute];

  return (
    <header className="sticky top-0 z-topbar flex h-topbar items-center justify-between gap-4 border-b border-subtle bg-sidebar/85 backdrop-blur-md px-5 sm:px-8 lg:px-10 shrink-0">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-md border border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          {meta.group && (
            <>
              <span className="hidden sm:inline text-ink-muted truncate">{meta.group}</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-ink-muted shrink-0" aria-hidden="true" />
            </>
          )}
          <span className="font-semibold text-ink-primary tracking-tight truncate">{meta.label}</span>
        </nav>
      </div>

      {/* Right: Search / Theme / Ask AI / Alerts / User */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search or run command"
          className="inline-flex h-8 items-center gap-2 rounded-md border border-subtle bg-surface px-2.5 text-xs text-ink-muted hover:border-strong hover:text-ink-secondary transition-colors sm:w-52 md:w-64"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline flex-1 text-left truncate">Search matters, CNRs…</span>
          <kbd className="hidden md:inline-flex items-center rounded border border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink-muted">
            ⌘K
          </kbd>
        </button>

        <div className="hidden md:flex">
          <ThemeSwitcher compact layoutId="topbar-theme-switcher" />
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => openAskAI()}
          leftIcon={<Sparkles className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />}
          className="h-8"
        >
          <span className="hidden sm:inline">Ask AI</span>
        </Button>

        <NotificationsPopover items={notifications} />
        <UserMenu />
      </div>
    </header>
  );
}
