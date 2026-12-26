import { useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Scale,
  Sparkles,
  FileCheck2,
  Building2,
} from 'lucide-react';
import {
  CAUSE_LIST,
  CAUSE_LIST_DAYS,
  CAUSE_LIST_TODAY,
  TEAM_BY_ID,
} from '@/data';
import type { AlertChannel, CauseListEntry, CauseListStatus } from '@/types/legal';
import { useAppState } from '@/context';
import {
  AvatarGroup,
  Badge,
  Button,
  EmptyState,
  SearchInput,
  StatusBadge,
  Tabs,
  Tooltip,
  type TabItem,
} from '@/components/ui';
import { cn, copyToClipboard, formatCNR } from '@/lib/utils';
import { EASE_IN_OUT_SMOOTH, SPRING_SNAPPY } from '@/lib/motion';

type CauseListFilter = 'all' | 'daily' | 'supplementary' | 'yellow-alert';

interface CourtHallGroup {
  key: string;
  court: string;
  courtHall: string;
  bench: string;
  entries: CauseListEntry[];
  yellowAlertCount: number;
  inSessionCount: number;
}

const ALERT_CHANNEL_META: Record<
  AlertChannel,
  { label: string; Icon: typeof Bell }
> = {
  WhatsApp: { label: 'WhatsApp alert active', Icon: MessageCircle },
  Email: { label: 'Email alert active', Icon: Mail },
  Push: { label: 'Push notification active', Icon: Bell },
};

const SESSION_BADGE_TONE: Record<CauseListEntry['sessionSlot'], 'neutral' | 'indigo' | 'amber'> = {
  'Morning (10:30 AM)': 'neutral',
  'Post-Lunch (02:15 PM)': 'indigo',
  'Urgent Mentioning (10:00 AM)': 'amber',
};

const STATUS_SORT_WEIGHT: Record<CauseListStatus, number> = {
  'In Session': 0,
  'Yellow Alert': 1,
  Listed: 2,
  'Passed Over': 3,
  Adjourned: 4,
};

export function CauseListView() {
  const { openMatterDrawer, openAskAI, navigate, addToast } = useAppState();
  const [selectedDate, setSelectedDate] = useState<string>(CAUSE_LIST_TODAY);
  const [filter, setFilter] = useState<CauseListFilter>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Day-level metadata for the 7-day rolling strip
  const dayStats = useMemo(() => {
    const map = new Map<string, { total: number; alerts: number; inSession: number }>();
    for (const day of CAUSE_LIST_DAYS) {
      const rows = CAUSE_LIST.filter((item) => item.date === day.date);
      map.set(day.date, {
        total: rows.length,
        alerts: rows.filter((item) => item.status === 'Yellow Alert').length,
        inSession: rows.filter((item) => item.status === 'In Session').length,
      });
    }
    return map;
  }, []);

  const selectedDayMeta = useMemo(
    () => CAUSE_LIST_DAYS.find((d) => d.date === selectedDate) ?? CAUSE_LIST_DAYS[5],
    [selectedDate]
  );

  const dayEntries = useMemo(
    () => CAUSE_LIST.filter((entry) => entry.date === selectedDate),
    [selectedDate]
  );

  const tabItems: TabItem<CauseListFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: dayEntries.length },
      {
        id: 'daily',
        label: 'Daily List',
        count: dayEntries.filter((e) => e.listType === 'Daily').length,
      },
      {
        id: 'supplementary',
        label: 'Supplementary',
        count: dayEntries.filter((e) => e.listType === 'Supplementary').length,
      },
      {
        id: 'yellow-alert',
        label: 'Yellow Alert',
        count: dayEntries.filter((e) => e.status === 'Yellow Alert').length,
      },
    ],
    [dayEntries]
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dayEntries
      .filter((entry) => {
        if (filter === 'daily' && entry.listType !== 'Daily') return false;
        if (filter === 'supplementary' && entry.listType !== 'Supplementary') return false;
        if (filter === 'yellow-alert' && entry.status !== 'Yellow Alert') return false;
        if (!q) return true;
        return (
          entry.caseTitle.toLowerCase().includes(q) ||
          entry.filingNumber.toLowerCase().includes(q) ||
          entry.cnr.toLowerCase().includes(q) ||
          formatCNR(entry.cnr).toLowerCase().includes(q) ||
          entry.court.toLowerCase().includes(q) ||
          entry.courtHall.toLowerCase().includes(q) ||
          entry.bench.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          STATUS_SORT_WEIGHT[a.status] - STATUS_SORT_WEIGHT[b.status] || a.itemNo - b.itemNo
      );
  }, [dayEntries, filter, search]);

  const groups: CourtHallGroup[] = useMemo(() => {
    const grouped = new Map<string, CourtHallGroup>();
    for (const entry of filteredEntries) {
      const key = `${entry.court}::${entry.courtHall}::${entry.bench}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.entries.push(entry);
        if (entry.status === 'Yellow Alert') existing.yellowAlertCount += 1;
        if (entry.status === 'In Session') existing.inSessionCount += 1;
      } else {
        grouped.set(key, {
          key,
          court: entry.court,
          courtHall: entry.courtHall,
          bench: entry.bench,
          entries: [entry],
          yellowAlertCount: entry.status === 'Yellow Alert' ? 1 : 0,
          inSessionCount: entry.status === 'In Session' ? 1 : 0,
        });
      }
    }
    return Array.from(grouped.values()).sort(
      (a, b) =>
        b.inSessionCount - a.inSessionCount ||
        b.yellowAlertCount - a.yellowAlertCount ||
        a.court.localeCompare(b.court)
    );
  }, [filteredEntries]);

  const allCollapsed = groups.length > 0 && groups.every((g) => collapsedGroups[g.key]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllGroups = () => {
    if (allCollapsed) {
      setCollapsedGroups({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of groups) {
        next[g.key] = true;
      }
      setCollapsedGroups(next);
    }
  };

  const handleCopyCNR = async (entryId: string, cnr: string) => {
    const raw = cnr.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const ok = await copyToClipboard(raw);
    if (ok) {
      setCopiedId(entryId);
      addToast({
        title: 'CNR copied',
        description: raw,
        variant: 'success',
        duration: 2400,
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entryId ? null : prev));
      }, 1800);
    } else {
      addToast({
        title: 'Copy failed',
        description: 'Select and copy the CNR manually.',
        variant: 'warning',
      });
    }
  };

  const handleViewNextListedDay = () => {
    const currentIndex = CAUSE_LIST_DAYS.findIndex((d) => d.date === selectedDate);
    const afterDays = CAUSE_LIST_DAYS.slice(currentIndex + 1);
    const nextMatch =
      afterDays.find((d) => (dayStats.get(d.date)?.total ?? 0) > 0) ??
      CAUSE_LIST_DAYS.find(
        (d) => d.date !== selectedDate && (dayStats.get(d.date)?.total ?? 0) > 0
      );
    if (nextMatch) {
      setSelectedDate(nextMatch.date);
      setFilter('all');
      setSearch('');
    }
  };

  const handleDownloadList = () => {
    addToast({
      title: 'Cause list briefing ready',
      description: `${selectedDayMeta.fullLabel} · ${filteredEntries.length} listed item${filteredEntries.length === 1 ? '' : 's'} queued (Sample Demo Data).`,
      variant: 'info',
    });
  };

  const dayYellowAlerts = dayEntries.filter((e) => e.status === 'Yellow Alert').length;
  const dayInSession = dayEntries.filter((e) => e.status === 'In Session').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">
            Daily Cause List
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Court-wise listings, supplementary items, and Yellow Alerts for{' '}
            <span className="font-medium text-ink-primary">{selectedDayMeta.fullLabel}</span>
            {selectedDayMeta.note ? ` · ${selectedDayMeta.note}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" size="md">
            Sample Demo Data
          </Badge>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Scale className="h-3.5 w-3.5" />}
            onClick={() => navigate('display-board')}
          >
            Display Board
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={handleDownloadList}
          >
            Export List
          </Button>
        </div>
      </div>

      {/* 7-day interactive rolling date strip */}
      <LayoutGroup id="cause-list-day-strip">
        <div
          role="tablist"
          aria-label="Select cause list date"
          className="grid grid-cols-7 gap-1.5 rounded-xl border border-subtle bg-surface p-1.5 overflow-x-auto"
        >
          {CAUSE_LIST_DAYS.map((day) => {
            const active = day.date === selectedDate;
            const isToday = day.date === CAUSE_LIST_TODAY;
            const stats = dayStats.get(day.date) ?? { total: 0, alerts: 0, inSession: 0 };

            return (
              <button
                key={day.date}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedDate(day.date);
                  setCollapsedGroups({});
                }}
                className={cn(
                  'relative flex min-w-[68px] flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-center outline-none transition-colors duration-150',
                  'focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                  !active && 'hover:bg-surface-subtle/80'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cause-list-active-day"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg border border-accent/30 bg-accent-soft"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'relative z-10 text-[11px] font-medium leading-none',
                    active ? 'text-accent' : 'text-ink-muted'
                  )}
                >
                  {day.dayShort}
                  {isToday && (
                    <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-status align-middle" />
                  )}
                </span>
                <span
                  className={cn(
                    'relative z-10 font-sans text-base font-semibold leading-tight tabular-nums',
                    active ? 'text-accent' : 'text-ink-primary'
                  )}
                >
                  {day.dayNum}
                </span>
                <div className="relative z-10 flex items-center justify-center gap-1.5 text-[11px] tabular-nums">
                  <span
                    className={cn(
                      stats.total > 0 ? 'text-ink-secondary' : 'text-ink-muted'
                    )}
                  >
                    {stats.total} listed
                  </span>
                  {stats.alerts > 0 && (
                    <span
                      title={`${stats.alerts} Yellow Alert${stats.alerts === 1 ? '' : 's'}`}
                      className="inline-flex h-1.5 w-1.5 rounded-full bg-amber-status shrink-0"
                      aria-label={`${stats.alerts} Yellow Alert`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Toolbar: Filter tabs + summary + search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs
            variant="pill"
            size="sm"
            layoutId="cause-list-filter-tabs"
            items={tabItems}
            value={filter}
            onChange={setFilter}
          />
          {dayInSession > 0 && (
            <Badge tone="emerald" size="sm" dot pulse>
              {dayInSession} In Session
            </Badge>
          )}
          {dayYellowAlerts > 0 && (
            <Badge tone="amber" size="sm" dot>
              {dayYellowAlerts} Yellow Alert{dayYellowAlerts === 1 ? '' : 's'}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search party, filing no., CNR, court…"
            containerClassName="flex-1 lg:w-72"
            aria-label="Search cause list"
          />
          {groups.length > 1 && (
            <Button variant="ghost" size="sm" onClick={toggleAllGroups}>
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </Button>
          )}
        </div>
      </div>

      {/* Court Hall & Coram expandable accordions */}
      {groups.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title={
            dayEntries.length === 0
              ? 'No matters listed on this date'
              : 'No listings match the current filter'
          }
          description={
            dayEntries.length === 0
              ? 'Try another sitting day on the 7-day strip or jump directly to the next listed date.'
              : 'Clear your search query or switch back to All listings to view every matter scheduled for this day.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {dayEntries.length > 0 && (filter !== 'all' || search.trim()) && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFilter('all');
                    setSearch('');
                  }}
                >
                  Clear Filters
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CalendarDays className="h-3.5 w-3.5" />}
                onClick={handleViewNextListedDay}
              >
                View Next Listed Day
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {groups.map((group) => {
            const isOpen = !collapsedGroups[group.key];
            return (
              <section
                key={group.key}
                className="overflow-hidden rounded-xl border border-subtle bg-surface"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
                >
                  <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                    <motion.span
                      animate={{ rotate: isOpen ? 90 : 0 }}
                      transition={{ duration: 0.22, ease: EASE_IN_OUT_SMOOTH }}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-ink-muted sm:mt-0"
                      aria-hidden="true"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </motion.span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
                          <Building2 className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          {group.court}
                        </span>
                        <span className="text-ink-muted" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-sm font-medium text-ink-secondary">
                          {group.courtHall}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">{group.bench}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {group.inSessionCount > 0 && (
                      <Badge tone="emerald" size="xs" dot pulse>
                        In Session
                      </Badge>
                    )}
                    {group.yellowAlertCount > 0 && (
                      <Badge tone="amber" size="xs" dot>
                        {group.yellowAlertCount} Alert{group.yellowAlertCount === 1 ? '' : 's'}
                      </Badge>
                    )}
                    <Badge tone="neutral" size="xs" mono>
                      {group.entries.length} {group.entries.length === 1 ? 'item' : 'items'}
                    </Badge>
                  </div>
                </button>

                {/* Zero-thrash CSS Grid 0fr -> 1fr accordion expansion */}
                <div
                  className="grid transition-[grid-template-rows,opacity] duration-[220ms]"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                    transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="divide-y divide-subtle border-t border-subtle">
                      {group.entries.map((entry) => {
                        const isCopied = copiedId === entry.id;
                        const isYellowAlert = entry.status === 'Yellow Alert';
                        const teamMembers = entry.advocateIds
                          .map((id) => TEAM_BY_ID[id])
                          .filter(Boolean)
                          .map((adv) => ({
                            name: adv.name,
                            initials: adv.initials,
                          }));

                        return (
                          <div
                            key={entry.id}
                            className={cn(
                              'flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 lg:flex-row lg:items-center lg:justify-between',
                              isYellowAlert
                                ? 'bg-amber-soft/35 hover:bg-amber-soft/50'
                                : 'hover:bg-surface-subtle/40'
                            )}
                          >
                            {/* Left: Item No. + Case info */}
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                                <span
                                  className={cn(
                                    'inline-flex h-10 min-w-[3.25rem] flex-col items-center justify-center rounded-lg px-2 font-mono tabular-nums',
                                    isYellowAlert
                                      ? 'bg-amber-soft text-amber-status'
                                      : entry.status === 'In Session'
                                        ? 'bg-emerald-soft text-emerald-status'
                                        : 'bg-surface-subtle text-ink-primary'
                                  )}
                                >
                                  <span className="text-[9px] font-medium uppercase leading-none opacity-80">
                                    Item
                                  </span>
                                  <span className="text-sm font-semibold leading-tight">
                                    {entry.itemNo}
                                  </span>
                                </span>
                              </div>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openMatterDrawer(entry.matterId)}
                                    className="text-left text-sm font-semibold text-ink-primary hover:text-accent transition-colors"
                                  >
                                    {entry.caseTitle}
                                  </button>
                                  <Badge
                                    tone={entry.listType === 'Supplementary' ? 'indigo' : 'neutral'}
                                    size="xs"
                                  >
                                    {entry.listType}
                                  </Badge>
                                  <StatusBadge
                                    status={entry.status}
                                    size="xs"
                                    pulse={entry.status === 'In Session'}
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                                  <span className="font-medium text-ink-primary">
                                    {entry.filingNumber}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyCNR(entry.id, entry.cnr)}
                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary bg-surface-subtle hover:bg-surface-hover hover:text-ink-primary transition-colors"
                                    title="Copy raw 16-character CNR"
                                  >
                                    <span>{formatCNR(entry.cnr)}</span>
                                    {isCopied ? (
                                      <Check className="h-3 w-3 text-emerald-status" />
                                    ) : (
                                      <Copy className="h-3 w-3 text-ink-muted" />
                                    )}
                                  </button>
                                  <span className="text-ink-muted">Purpose: {entry.purpose}</span>
                                  <Badge
                                    tone={SESSION_BADGE_TONE[entry.sessionSlot]}
                                    size="xs"
                                  >
                                    <Clock className="h-2.5 w-2.5" />
                                    {entry.sessionSlot}
                                  </Badge>
                                </div>

                                {entry.note && (
                                  <p
                                    className={cn(
                                      'flex items-start gap-1.5 text-xs leading-relaxed',
                                      isYellowAlert
                                        ? 'text-amber-status font-medium'
                                        : 'text-ink-secondary'
                                    )}
                                  >
                                    {isYellowAlert && (
                                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    )}
                                    <span>{entry.note}</span>
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Right: Channels, Team, Quick Actions */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pl-[4rem] lg:flex-nowrap lg:justify-end lg:pl-0 shrink-0">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1" aria-label="Alert channels">
                                  {entry.alertChannels.map((ch) => {
                                    const meta = ALERT_CHANNEL_META[ch];
                                    const Icon = meta.Icon;
                                    return (
                                      <Tooltip key={ch} content={meta.label}>
                                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-surface-subtle text-ink-secondary">
                                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                          <span className="sr-only">{meta.label}</span>
                                        </span>
                                      </Tooltip>
                                    );
                                  })}
                                </div>
                                {teamMembers.length > 0 && (
                                  <AvatarGroup items={teamMembers} max={3} size="xs" />
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <Button
                                  variant="outline"
                                  size="xs"
                                  leftIcon={<ExternalLink className="h-3 w-3" />}
                                  onClick={() => openMatterDrawer(entry.matterId)}
                                >
                                  Open Matter
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  leftIcon={<FileCheck2 className="h-3 w-3" />}
                                  onClick={() => navigate('hearings-workspace')}
                                >
                                  Prep
                                </Button>
                                <Button
                                  variant="accent-soft"
                                  size="xs"
                                  leftIcon={<Sparkles className="h-3 w-3" />}
                                  onClick={() =>
                                    openAskAI({
                                      matterId: entry.matterId,
                                      matterTitle: entry.caseTitle,
                                    })
                                  }
                                >
                                  Ask AI
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
