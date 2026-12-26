import { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  Clock,
  ExternalLink,
  Gavel,
  Info,
  MoonStar,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { CAUSE_LIST, CAUSE_LIST_TODAY, DISPLAY_BOARDS } from '@/data';
import type { DisplayBoardCourtroom } from '@/types/legal';
import { useAppState } from '@/context';
import { Badge, Button, StatusBadge } from '@/components/ui';
import { cn, formatShortDate } from '@/lib/utils';
import { SPRING_SNAPPY } from '@/lib/motion';

const AUTO_REFRESH_SECONDS = 30;

function formatCurrentIST(): string {
  return (
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }) + ' IST'
  );
}

function getProximityCopy(room: DisplayBoardCourtroom): {
  label: string;
  urgent: boolean;
} | null {
  if (!room.myMatterId || room.myMatterItem === undefined) return null;
  const diff = room.myMatterItem - room.currentItem;
  if (diff === 0) {
    return {
      label: `Your Matter: Item ${room.myMatterItem} · Now Being Called`,
      urgent: true,
    };
  }
  if (diff > 0 && diff <= 3) {
    return {
      label: `Your Matter: Item ${room.myMatterItem} · ${diff} item${diff === 1 ? '' : 's'} away — Yellow Alert`,
      urgent: true,
    };
  }
  if (diff > 3) {
    return {
      label: `Your Matter: Item ${room.myMatterItem} · ${diff} items away`,
      urgent: false,
    };
  }
  return {
    label: `Your Matter: Item ${room.myMatterItem} · Passed earlier`,
    urgent: false,
  };
}

export function DisplayBoardView() {
  const shouldReduceMotion = useReducedMotion();
  const { openMatterDrawer, navigate, addToast } = useAppState();
  const [selectedBoardId, setSelectedBoardId] = useState<string>(DISPLAY_BOARDS[0].id);
  const [closedPreview, setClosedPreview] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const [lastSyncedMap, setLastSyncedMap] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const b of DISPLAY_BOARDS) {
      init[b.id] = b.lastSyncedAt;
    }
    return init;
  });

  const board = useMemo(
    () => DISPLAY_BOARDS.find((b) => b.id === selectedBoardId) ?? DISPLAY_BOARDS[0],
    [selectedBoardId]
  );

  const runSync = useCallback(
    (manual = false) => {
      if (closedPreview) return;
      setSyncing(true);
      window.setTimeout(() => {
        const ts = formatCurrentIST();
        setLastSyncedMap((prev) => ({ ...prev, [board.id]: ts }));
        setCountdown(AUTO_REFRESH_SECONDS);
        setSyncing(false);
        if (manual) {
          addToast({
            title: `${board.shortName} board synced`,
            description: `Updated at ${ts} (Sample Demo Data).`,
            variant: 'success',
            duration: 2400,
          });
        }
      }, 420);
    },
    [board.id, board.shortName, closedPreview, addToast]
  );

  // Auto-refresh countdown loop (paused when viewing closed session)
  useEffect(() => {
    if (closedPreview) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setLastSyncedMap((m) => ({ ...m, [board.id]: formatCurrentIST() }));
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [board.id, closedPreview]);

  const boardMetrics = useMemo(() => {
    const rooms = board.courtrooms;
    return {
      inSession: rooms.filter((r) => r.status === 'In Session').length,
      passingOrLunch: rooms.filter(
        (r) => r.status === 'Passing Over' || r.status === 'Rising for Lunch'
      ).length,
      yellowAlerts: rooms.filter((r) => r.proximityAlert).length,
      tracked: rooms.filter((r) => Boolean(r.myMatterId)).length,
    };
  }, [board]);

  const upcomingMattersForCourt = useMemo(() => {
    const exactCourt = CAUSE_LIST.filter(
      (c) => c.court === board.court && c.date >= CAUSE_LIST_TODAY
    );
    if (exactCourt.length > 0) return exactCourt.slice(0, 4);
    return CAUSE_LIST.filter((c) => c.date >= CAUSE_LIST_TODAY).slice(0, 4);
  }, [board.court]);

  const sortedCourtrooms = useMemo(
    () =>
      [...board.courtrooms].sort(
        (a, b) =>
          Number(b.proximityAlert) - Number(a.proximityAlert) ||
          Number(Boolean(b.myMatterId)) - Number(Boolean(a.myMatterId)) ||
          (a.status === 'In Session' ? 0 : 1) - (b.status === 'In Session' ? 0 : 1)
      ),
    [board.courtrooms]
  );

  const progressScale = closedPreview ? 0 : countdown / AUTO_REFRESH_SECONDS;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">
            Display Board
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Live courtroom serials, bench status, and proximity alerts across active establishments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary">
            <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
              {!closedPreview && !shouldReduceMotion && (
                <span className="absolute inset-0 rounded-full bg-emerald-status animate-live-pulse" />
              )}
              <span
                className={cn(
                  'relative h-2 w-2 rounded-full',
                  closedPreview ? 'bg-ink-muted' : 'bg-emerald-status'
                )}
              />
            </span>
            <span className="whitespace-nowrap">
              {closedPreview ? 'Closed Session Preview' : 'LIVE · eCourts Sync'}
            </span>
          </span>

          <Button
            variant={closedPreview ? 'primary' : 'outline'}
            size="sm"
            leftIcon={
              closedPreview ? (
                <Radio className="h-3.5 w-3.5" />
              ) : (
                <MoonStar className="h-3.5 w-3.5" />
              )
            }
            onClick={() => setClosedPreview((prev) => !prev)}
          >
            {closedPreview ? 'Back to Live Board' : 'View Closed Session'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={closedPreview || syncing}
            leftIcon={
              <RefreshCw
                className={cn('h-3.5 w-3.5', syncing && 'animate-spin')}
                aria-hidden="true"
              />
            }
            onClick={() => runSync(true)}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Court Establishment selector */}
      <LayoutGroup id="display-board-court-tabs">
        <div
          role="tablist"
          aria-label="Select court establishment"
          className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-subtle bg-surface p-1.5 scrollbar-none"
        >
          {DISPLAY_BOARDS.map((item) => {
            const active = item.id === selectedBoardId;
            const alertCount = item.courtrooms.filter((r) => r.proximityAlert).length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedBoardId(item.id);
                  setCountdown(AUTO_REFRESH_SECONDS);
                }}
                className={cn(
                  'relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs sm:text-sm font-medium outline-none transition-colors duration-150',
                  'focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                  active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="display-board-court-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg border border-subtle bg-surface-subtle"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>{item.shortName}</span>
                  {alertCount > 0 && !closedPreview && (
                    <span
                      className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-amber-soft px-1.5 font-mono text-[10px] font-semibold text-amber-status tabular-nums"
                      title={`${alertCount} Yellow Alert${alertCount === 1 ? '' : 's'}`}
                    >
                      {alertCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Auto-refresh countdown bar + establishment meta */}
      <div className="overflow-hidden rounded-xl border border-subtle bg-surface">
        <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Building2 className="h-4 w-4 text-ink-muted shrink-0" />
              <h2 className="text-sm font-semibold text-ink-primary">{board.court}</h2>
              <Badge tone="neutral" size="xs">
                {board.city}
              </Badge>
              <Badge tone="neutral" size="xs">
                Sample Demo Data
              </Badge>
            </div>
            {board.noticeBanner && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                <Info className="h-3.5 w-3.5 text-accent shrink-0" />
                <span>{board.noticeBanner}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary shrink-0">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Clock className="h-3.5 w-3.5 text-ink-muted" />
              Last sync: {lastSyncedMap[board.id] ?? board.lastSyncedAt}
            </span>
            {!closedPreview && (
              <span className="font-mono tabular-nums text-ink-muted">
                Next poll in {countdown}s
              </span>
            )}
          </div>
        </div>

        {/* GPU-safe countdown progress bar */}
        <div className="h-0.5 w-full bg-surface-subtle overflow-hidden" aria-hidden="true">
          <div
            className="h-full origin-left bg-accent transition-transform duration-700 ease-linear"
            style={{ transform: `scaleX(${progressScale})` }}
          />
        </div>
      </div>

      {/* Closed Session Preview OR Live Courtroom Grid */}
      {closedPreview ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-subtle bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2">
                  <Badge tone="neutral" size="sm" dot>
                    Bench Rising / Adjourned for the Day
                  </Badge>
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                  Court Session Adjourned / Closed — {board.shortName}
                </h2>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  All active courtroom boards for {board.court} have risen for the day. Regular
                  serial updates and eCourts Sync will resume automatically at the next scheduled
                  sitting. Daily Cause List is published by the Registry the previous evening.
                </p>
              </div>

              <div className="flex flex-col gap-2 rounded-lg bg-surface-subtle p-4 shrink-0 min-w-[230px]">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Next Sitting
                </span>
                <span className="text-base font-semibold text-ink-primary tabular-nums">
                  {formatShortDate(board.nextSessionDate)}
                </span>
                <span className="font-mono text-xs text-ink-secondary tabular-nums">
                  {board.nextSessionTime}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Radio className="h-3.5 w-3.5" />}
                onClick={() => setClosedPreview(false)}
              >
                Return to Live Board
              </Button>
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('cause-list')}
              >
                Open Daily Cause List
              </Button>
            </div>
          </div>

          {/* Upcoming listed matters preview */}
          <div className="rounded-xl border border-subtle bg-surface overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-subtle px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">
                  Upcoming Listed Matters
                </h3>
                <p className="text-xs text-ink-secondary">
                  Preview of matters scheduled for {board.shortName} ahead of the next sitting.
                </p>
              </div>
              <Badge tone="neutral" size="xs" mono>
                {upcomingMattersForCourt.length} scheduled
              </Badge>
            </div>
            <div className="divide-y divide-subtle">
              {upcomingMattersForCourt.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-surface-subtle/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-primary tabular-nums">
                        Item {entry.itemNo}
                      </span>
                      <button
                        type="button"
                        onClick={() => openMatterDrawer(entry.matterId)}
                        className="text-sm font-medium text-ink-primary hover:text-accent transition-colors text-left"
                      >
                        {entry.caseTitle}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {entry.filingNumber} · {entry.courtHall} · {entry.sessionSlot}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone="neutral" size="xs" mono>
                      {formatShortDate(entry.date)}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="xs"
                      leftIcon={<ExternalLink className="h-3 w-3" />}
                      onClick={() => openMatterDrawer(entry.matterId)}
                    >
                      Open
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Compact board summary strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
              <p className="text-xs text-ink-secondary">In Session</p>
              <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                {boardMetrics.inSession}
                <span className="ml-1.5 text-xs font-normal text-ink-muted">
                  / {board.courtrooms.length} benches
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
              <p className="text-xs text-ink-secondary">Passing Over / Lunch</p>
              <p className="mt-1 text-xl font-semibold text-ink-primary tabular-nums">
                {boardMetrics.passingOrLunch}
              </p>
            </div>
            <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
              <p className="text-xs text-ink-secondary">Yellow Alerts</p>
              <p
                className={cn(
                  'mt-1 text-xl font-semibold tabular-nums',
                  boardMetrics.yellowAlerts > 0 ? 'text-amber-status' : 'text-ink-primary'
                )}
              >
                {boardMetrics.yellowAlerts}
              </p>
            </div>
            <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
              <p className="text-xs text-ink-secondary">Tracked Matters</p>
              <p className="mt-1 text-xl font-semibold text-accent tabular-nums">
                {boardMetrics.tracked}
              </p>
            </div>
          </div>

          {/* Live Courtroom cards grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sortedCourtrooms.map((room) => {
              const proximity = getProximityCopy(room);
              const isInactive = room.status === 'Adjourned' || room.status === 'Closed';
              return (
                <motion.article
                  key={room.id}
                  layout="position"
                  whileHover={{ y: -1 }}
                  transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                  className={cn(
                    'flex flex-col rounded-xl border bg-surface transition-colors duration-150 overflow-hidden',
                    proximity?.urgent
                      ? 'border-amber-status/50'
                      : 'border-subtle hover:border-strong'
                  )}
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink-primary inline-flex items-center gap-1.5">
                          <Gavel className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          {room.courtHall}
                        </h3>
                        <Badge
                          tone={room.listType === 'Supplementary' ? 'indigo' : 'neutral'}
                          size="xs"
                        >
                          {room.listType}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-secondary leading-relaxed">
                        {room.bench}
                      </p>
                    </div>
                    <StatusBadge
                      status={room.status}
                      size="xs"
                      pulse={room.status === 'In Session'}
                    />
                  </div>

                  {/* Current vs Next Item prominent readout */}
                  <div className="grid grid-cols-2 gap-2 px-4">
                    <div className="rounded-lg bg-surface-subtle px-3 py-2.5">
                      <span className="text-[11px] font-medium text-ink-muted">Current Item</span>
                      <div className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink-primary tabular-nums leading-none">
                        {isInactive || room.currentItem === 0 ? '—' : room.currentItem}
                      </div>
                    </div>
                    <div className="rounded-lg bg-surface-subtle/65 px-3 py-2.5">
                      <span className="text-[11px] font-medium text-ink-muted">Next Item</span>
                      <div className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink-secondary tabular-nums leading-none">
                        {isInactive || room.nextItem === 0 ? '—' : room.nextItem}
                      </div>
                    </div>
                  </div>

                  {/* Active matter readout */}
                  <div className="flex-1 px-4 pt-3 pb-3">
                    <p className="text-xs font-medium text-ink-primary line-clamp-2 leading-snug">
                      {room.currentCaseTitle}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                      {room.currentFilingNo}
                    </p>
                  </div>

                  {/* Proximity strip when myMatterId is linked */}
                  {room.myMatterId && proximity && (
                    <button
                      type="button"
                      onClick={() => openMatterDrawer(room.myMatterId!)}
                      className={cn(
                        'mx-4 mb-3 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors duration-150',
                        proximity.urgent
                          ? 'bg-amber-soft text-amber-status hover:opacity-90'
                          : 'bg-accent-soft text-accent hover:opacity-90'
                      )}
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        {proximity.urgent && (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{proximity.label}</span>
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </button>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between border-t border-subtle bg-surface-subtle/35 px-4 py-2 text-[11px] text-ink-muted">
                    <span className="tabular-nums">
                      {room.itemsRemainingToday > 0
                        ? `${room.itemsRemainingToday} remaining today`
                        : 'No items remaining'}
                    </span>
                    <span className="font-mono tabular-nums">Updated {room.updatedAt}</span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
