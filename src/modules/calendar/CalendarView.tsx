import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CALENDAR_EVENTS,
  MATTERS,
  TEAM,
  getAdvocateById,
  getMatterById,
} from '@/data';
import type { AdvocateId, CalendarEvent, CalendarEventType, MatterId } from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  Modal,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui';
import { cn, formatShortDate } from '@/lib/utils';
import { pageTransitionVariants } from '@/lib/motion';

type CalendarMode = 'month' | 'week' | 'day';

const DEFAULT_TODAY = '2026-12-26';

const EVENT_TYPE_META: Record<
  CalendarEventType,
  {
    label: string;
    shortLabel: string;
    pillClass: string;
    dotClass: string;
    badgeTone: 'accent' | 'amber' | 'indigo' | 'emerald' | 'neutral';
  }
> = {
  hearing: {
    label: 'Court Hearing',
    shortLabel: 'Hearing',
    pillClass: 'bg-accent-soft text-accent hover:opacity-90',
    dotClass: 'bg-accent',
    badgeTone: 'accent',
  },
  filing: {
    label: 'Filing Deadline',
    shortLabel: 'Filing',
    pillClass: 'bg-amber-soft text-amber-status hover:opacity-90',
    dotClass: 'bg-amber-status',
    badgeTone: 'amber',
  },
  conference: {
    label: 'Client Conference',
    shortLabel: 'Conference',
    pillClass: 'bg-indigo-soft text-indigo-status hover:opacity-90',
    dotClass: 'bg-indigo-status',
    badgeTone: 'indigo',
  },
  order: {
    label: 'Expected Order',
    shortLabel: 'Order',
    pillClass: 'bg-emerald-soft text-emerald-status hover:opacity-90',
    dotClass: 'bg-emerald-status',
    badgeTone: 'emerald',
  },
  mediation: {
    label: 'Mediation / ADR',
    shortLabel: 'Mediation',
    pillClass: 'bg-rose-soft text-rose-status hover:opacity-90',
    dotClass: 'bg-rose-status',
    badgeTone: 'neutral',
  },
};

const ALL_EVENT_TYPES: CalendarEventType[] = ['hearing', 'filing', 'conference', 'order', 'mediation'];
const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function addMonths(iso: string, delta: number): string {
  const d = parseIsoDate(iso);
  const targetDay = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + delta);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(targetDay, maxDay));
  return toIsoDate(d);
}

function getMonthGridDays(year: number, monthIndex: number): Array<{ iso: string; day: number; inMonth: boolean }> {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - startOffset);

  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
  for (let i = 0; i < 35; i++) {
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      iso: toIsoDate(current),
      day: current.getDate(),
      inMonth: current.getMonth() === monthIndex,
    });
  }

  // Add 6th row only if the month spills beyond 35 cells
  const lastCellDate = parseIsoDate(cells[cells.length - 1].iso);
  const nextDate = new Date(lastCellDate.getFullYear(), lastCellDate.getMonth(), lastCellDate.getDate() + 1);
  if (nextDate.getMonth() === monthIndex) {
    for (let i = 0; i < 7; i++) {
      const current = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate() + i);
      cells.push({
        iso: toIsoDate(current),
        day: current.getDate(),
        inMonth: current.getMonth() === monthIndex,
      });
    }
  }

  return cells;
}

function getWeekDays(anchorIso: string): string[] {
  const anchor = parseIsoDate(anchorIso);
  const offset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - offset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return toIsoDate(d);
  });
}

function formatMonthHeading(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

function formatTimeRange(start: string, end: string, allDay?: boolean): string {
  if (allDay) return 'All day';
  return `${start} – ${end}`;
}

export function CalendarView() {
  const { openMatterDrawer, openAskAI, addToast } = useAppState();
  const [events, setEvents] = useState<CalendarEvent[]>(() => [...CALENDAR_EVENTS]);
  const [mode, setMode] = useState<CalendarMode>('month');
  const [selectedDate, setSelectedDate] = useState<string>(DEFAULT_TODAY);
  const [activeTypes, setActiveTypes] = useState<CalendarEventType[]>(ALL_EVENT_TYPES);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Form state for "+ Schedule Event"
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('hearing');
  const [eventDate, setEventDate] = useState(DEFAULT_TODAY);
  const [startTime, setStartTime] = useState('10:30');
  const [endTime, setEndTime] = useState('11:30');
  const [matterId, setMatterId] = useState<MatterId>('MAT-001');
  const [advocateId, setAdvocateId] = useState<AdvocateId>('ADV-001');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const visibleEvents = useMemo(() => {
    const typeSet = new Set(activeTypes);
    return events
      .filter((ev) => typeSet.has(ev.type))
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [events, activeTypes]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of visibleEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [visibleEvents]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const selectedMatter = useMemo(
    () => (selectedEvent ? getMatterById(selectedEvent.matterId) : null),
    [selectedEvent]
  );

  const anchorDate = parseIsoDate(selectedDate);
  const monthCells = useMemo(
    () => getMonthGridDays(anchorDate.getFullYear(), anchorDate.getMonth()),
    [anchorDate.getFullYear(), anchorDate.getMonth()]
  );
  const weekDates = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const dayEvents = useMemo(() => eventsByDate.get(selectedDate) ?? [], [eventsByDate, selectedDate]);

  const toggleTypeFilter = (type: CalendarEventType) => {
    setActiveTypes((prev) => {
      if (prev.includes(type)) {
        if (prev.length === 1) return ALL_EVENT_TYPES;
        return prev.filter((t) => t !== type);
      }
      return [...prev, type];
    });
  };

  const handleNavigate = (dir: -1 | 1) => {
    if (mode === 'month') setSelectedDate((prev) => addMonths(prev, dir));
    else if (mode === 'week') setSelectedDate((prev) => addDays(prev, dir * 7));
    else setSelectedDate((prev) => addDays(prev, dir));
  };

  const handleJumpToday = () => {
    setSelectedDate(DEFAULT_TODAY);
  };

  const openScheduleModal = (presetDate?: string) => {
    setEventDate(presetDate ?? selectedDate);
    const defaultMatter = getMatterById(matterId);
    setLocation(`${defaultMatter.courtHall}, ${defaultMatter.court}`);
    setFormError('');
    setCreateOpen(true);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Enter an event title to continue.');
      return;
    }
    if (startTime >= endTime) {
      setFormError('End time must be after start time.');
      return;
    }
    const linkedMatter = getMatterById(matterId);
    const newEvent: CalendarEvent = {
      id: `CAL-NEW-${Date.now()}`,
      title: trimmed,
      type: eventType,
      date: eventDate,
      startTime,
      endTime,
      matterId,
      advocateIds: [advocateId],
      location: location.trim() || `${linkedMatter.courtHall}, ${linkedMatter.court}`,
      description: description.trim() || `Scheduled ${EVENT_TYPE_META[eventType].label.toLowerCase()} for ${linkedMatter.filingNumber}.`,
      status: 'Confirmed',
    };

    setEvents((prev) => [...prev, newEvent]);
    setSelectedDate(eventDate);
    setActiveTypes((prev) => (prev.includes(eventType) ? prev : [...prev, eventType]));
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    setFormError('');
    addToast({
      title: 'Event scheduled',
      description: `${newEvent.title} · ${formatShortDate(eventDate)} (${startTime})`,
      variant: 'success',
    });
  };

  const headingLabel = useMemo(() => {
    if (mode === 'month') return formatMonthHeading(selectedDate);
    if (mode === 'week') {
      const start = parseIsoDate(weekDates[0]);
      const end = parseIsoDate(weekDates[6]);
      return `${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    }
    return parseIsoDate(selectedDate).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [mode, selectedDate, weekDates]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary leading-tight">
            Calendar
          </h1>
          <p className="text-sm text-ink-secondary">
            Hearings, filing deadlines, client conferences &amp; expected orders
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => openScheduleModal()}
        >
          Schedule Event
        </Button>
      </header>

      {/* Toolbar */}
      <Card padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-subtle bg-surface">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label="Previous period"
              className="inline-flex h-8 w-8 items-center justify-center rounded-l-md text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="h-8 border-x border-subtle px-3 text-xs font-medium text-ink-primary hover:bg-surface-subtle transition-colors"
            >
              Today · 26 Dec
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label="Next period"
              className="inline-flex h-8 w-8 items-center justify-center rounded-r-md text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="ml-1 text-base font-semibold text-ink-primary tracking-tight tabular-nums">
            {headingLabel}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Tabs<CalendarMode>
            variant="pill"
            size="sm"
            layoutId="calendar-view-tabs"
            value={mode}
            onChange={setMode}
            items={[
              { id: 'month', label: 'Month' },
              { id: 'week', label: 'Week' },
              { id: 'day', label: 'Day', count: dayEvents.length },
            ]}
          />
        </div>
      </Card>

      {/* Event Type Filter Chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter calendar by event type">
        {ALL_EVENT_TYPES.map((type) => {
          const meta = EVENT_TYPE_META[type];
          const active = activeTypes.includes(type);
          const count = events.filter((e) => e.type === type).length;
          return (
            <button
              key={type}
              type="button"
              onClick={() => toggleTypeFilter(type)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-strong bg-surface text-ink-primary'
                  : 'border-subtle bg-surface-subtle/50 text-ink-muted hover:text-ink-secondary'
              )}
            >
              <span className={cn('h-2 w-2 rounded-full', meta.dotClass, !active && 'opacity-40')} aria-hidden="true" />
              <span>{meta.label}</span>
              <span className="tabular-nums text-[11px] text-ink-muted">{count}</span>
            </button>
          );
        })}
        {activeTypes.length < ALL_EVENT_TYPES.length && (
          <button
            type="button"
            onClick={() => setActiveTypes(ALL_EVENT_TYPES)}
            className="text-xs font-medium text-accent hover:underline px-1.5"
          >
            Reset
          </button>
        )}
      </div>

      {/* Calendar Stage */}
      <AnimatePresence mode="wait" initial={false}>
        {mode === 'month' && (
          <motion.div
            key={`month-${anchorDate.getFullYear()}-${anchorDate.getMonth()}`}
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <div className="min-w-[760px]">
                  {/* Weekday header */}
                  <div className="grid grid-cols-7 border-b border-subtle bg-surface-subtle/60">
                    {WEEKDAYS_MON.map((day) => (
                      <div
                        key={day}
                        className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Month cells */}
                  <div className="grid grid-cols-7 divide-x divide-y divide-subtle">
                    {monthCells.map((cell) => {
                      const cellEvents = eventsByDate.get(cell.iso) ?? [];
                      const isToday = cell.iso === DEFAULT_TODAY;
                      const isSelected = cell.iso === selectedDate;
                      const visibleSlice = cellEvents.slice(0, 3);
                      const overflow = cellEvents.length - visibleSlice.length;

                      return (
                        <div
                          key={cell.iso}
                          onClick={() => setSelectedDate(cell.iso)}
                          className={cn(
                            'group flex min-h-[118px] flex-col gap-1.5 p-2 transition-colors cursor-pointer',
                            !cell.inMonth && 'bg-surface-subtle/35',
                            isSelected && 'bg-accent-soft/25',
                            cell.inMonth && !isSelected && 'hover:bg-surface-subtle/40'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={cn(
                                'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-xs font-medium tabular-nums',
                                isToday
                                  ? 'bg-accent text-accent-foreground font-semibold'
                                  : cell.inMonth
                                    ? 'text-ink-primary'
                                    : 'text-ink-muted/70'
                              )}
                            >
                              {cell.day}
                            </span>
                            {cellEvents.length > 0 && (
                              <span className="text-[10px] font-medium text-ink-muted tabular-nums">
                                {cellEvents.length}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col gap-1">
                            {visibleSlice.map((ev) => {
                              const meta = EVENT_TYPE_META[ev.type];
                              return (
                                <button
                                  key={ev.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEventId(ev.id);
                                  }}
                                  className={cn(
                                    'flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] font-medium transition-opacity',
                                    meta.pillClass
                                  )}
                                  title={`${ev.startTime} · ${ev.title}`}
                                >
                                  <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dotClass)} aria-hidden="true" />
                                  <span className="truncate">{ev.title}</span>
                                </button>
                              );
                            })}
                            {overflow > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDate(cell.iso);
                                  setMode('day');
                                }}
                                className="px-1.5 py-0.5 text-left text-[11px] font-medium text-ink-secondary hover:text-accent tabular-nums"
                              >
                                +{overflow} more
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        {mode === 'week' && (
          <motion.div
            key={`week-${weekDates[0]}`}
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-7"
          >
            {weekDates.map((iso) => {
              const dateObj = parseIsoDate(iso);
              const list = eventsByDate.get(iso) ?? [];
              const isToday = iso === DEFAULT_TODAY;
              const isSelected = iso === selectedDate;
              return (
                <Card
                  key={iso}
                  padding="sm"
                  className={cn(
                    'flex min-h-[260px] flex-col gap-3',
                    isSelected && 'border-accent'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(iso);
                      setMode('day');
                    }}
                    className="flex items-center justify-between border-b border-subtle pb-2 text-left"
                  >
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                        {dateObj.toLocaleDateString('en-IN', { weekday: 'short' })}
                      </p>
                      <p
                        className={cn(
                          'mt-0.5 text-lg font-semibold tabular-nums leading-none',
                          isToday ? 'text-accent' : 'text-ink-primary'
                        )}
                      >
                        {dateObj.getDate()}
                      </p>
                    </div>
                    {isToday && (
                      <Badge tone="accent" size="xs">
                        Today
                      </Badge>
                    )}
                  </button>

                  {list.length === 0 ? (
                    <p className="text-xs text-ink-muted pt-2">No scheduled events.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {list.map((ev) => {
                        const meta = EVENT_TYPE_META[ev.type];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEventId(ev.id)}
                            className="flex flex-col gap-1.5 rounded-md border border-subtle bg-surface-subtle/50 p-2.5 text-left transition-colors hover:border-strong hover:bg-surface-hover/50"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                                  meta.pillClass
                                )}
                              >
                                <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
                                {meta.shortLabel}
                              </span>
                              <span className="code-id text-[10px] text-ink-muted">{ev.startTime}</span>
                            </div>
                            <p className="text-xs font-medium text-ink-primary leading-snug line-clamp-2">
                              {ev.title}
                            </p>
                            <span className="code-id text-[10px] text-ink-muted">{ev.matterId}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })}
          </motion.div>
        )}

        {mode === 'day' && (
          <motion.div
            key={`day-${selectedDate}`}
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {dayEvents.length === 0 ? (
              <EmptyState
                icon={<CalendarIcon className="h-5 w-5" />}
                title="No events scheduled for this day"
                description={`Nothing is listed on ${formatShortDate(selectedDate)} under the current filters.`}
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => openScheduleModal(selectedDate)}
                  >
                    Schedule Event
                  </Button>
                }
              />
            ) : (
              <Card padding="none" className="overflow-hidden">
                <div className="divide-y divide-subtle">
                  {dayEvents.map((ev) => {
                    const meta = EVENT_TYPE_META[ev.type];
                    const matter = getMatterById(ev.matterId);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEventId(ev.id)}
                        className="flex w-full flex-col gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-subtle/60 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="w-[92px] shrink-0 pt-0.5">
                            <p className="code-id text-sm font-semibold text-ink-primary">{ev.startTime}</p>
                            <p className="code-id text-[11px] text-ink-muted">{ev.endTime}</p>
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
                                  meta.pillClass
                                )}
                              >
                                <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
                                {meta.label}
                              </span>
                              <span className="code-id text-[11px] text-ink-muted">{ev.matterId}</span>
                              <StatusBadge status={ev.status} size="xs" />
                            </div>
                            <p className="text-sm font-semibold text-ink-primary leading-snug">
                              {ev.title}
                            </p>
                            <p className="text-xs text-ink-secondary">{ev.description}</p>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted pt-0.5">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                {ev.location}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Scale className="h-3.5 w-3.5 shrink-0" />
                                {matter.filingNumber}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pl-[108px] sm:pl-0 shrink-0">
                          {ev.advocateIds.map((advId) => {
                            const adv = getAdvocateById(advId);
                            return (
                              <Avatar key={advId} name={adv.name} initials={adv.initials} size="sm" />
                            );
                          })}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Detail Slide-Over Drawer */}
      <Drawer
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEventId(null)}
        title={selectedEvent?.title}
        description={
          selectedEvent ? `${formatShortDate(selectedEvent.date)} · ${formatTimeRange(selectedEvent.startTime, selectedEvent.endTime, selectedEvent.allDay)}` : undefined
        }
        size="md"
        footer={
          selectedEvent && selectedMatter ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
                onClick={() => {
                  const ev = selectedEvent;
                  const mat = selectedMatter;
                  setSelectedEventId(null);
                  openAskAI({
                    matterId: mat.id,
                    matterTitle: mat.shortTitle,
                    initialPrompt: `Prepare a concise briefing checklist for "${ev.title}" on ${formatShortDate(ev.date)} in ${ev.location}.`,
                  });
                }}
              >
                Ask AI
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Briefcase className="h-3.5 w-3.5" />}
                onClick={() => {
                  const id = selectedEvent.matterId;
                  setSelectedEventId(null);
                  openMatterDrawer(id);
                }}
              >
                Open Matter
              </Button>
            </>
          ) : null
        }
      >
        {selectedEvent && selectedMatter && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  EVENT_TYPE_META[selectedEvent.type].pillClass
                )}
              >
                <span
                  className={cn('h-1.5 w-1.5 rounded-full', EVENT_TYPE_META[selectedEvent.type].dotClass)}
                  aria-hidden="true"
                />
                {EVENT_TYPE_META[selectedEvent.type].label}
              </span>
              <StatusBadge status={selectedEvent.status} size="sm" />
              <Badge tone="neutral" size="sm" mono>
                {selectedEvent.matterId}
              </Badge>
            </div>

            <div className="space-y-3 rounded-lg border border-subtle bg-surface-subtle/50 p-4 text-sm">
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-ink-muted mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-ink-muted">Date &amp; Time</p>
                  <p className="font-medium text-ink-primary tabular-nums">
                    {formatShortDate(selectedEvent.date)} ·{' '}
                    {formatTimeRange(selectedEvent.startTime, selectedEvent.endTime, selectedEvent.allDay)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-ink-muted mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-ink-muted">Location / Court Hall</p>
                  <p className="font-medium text-ink-primary">{selectedEvent.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Scale className="h-4 w-4 text-ink-muted mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink-muted">Court &amp; Coram</p>
                  <p className="font-medium text-ink-primary">{selectedMatter.court}</p>
                  <p className="text-xs text-ink-secondary mt-0.5">{selectedMatter.coram}</p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Linked Matter
              </p>
              <div className="rounded-lg border border-subtle p-3.5">
                <p className="text-sm font-medium text-ink-primary">{selectedMatter.title}</p>
                <p className="mt-1 code-id text-xs text-ink-secondary">
                  {selectedMatter.filingNumber} · {selectedMatter.courtHall}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Briefing Notes
              </p>
              <p className="text-sm text-ink-secondary leading-relaxed">{selectedEvent.description}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <Users className="h-3.5 w-3.5" />
                Assigned Counsel
              </div>
              <div className="flex flex-col gap-2">
                {selectedEvent.advocateIds.map((advId) => {
                  const adv = getAdvocateById(advId);
                  return (
                    <div
                      key={advId}
                      className="flex items-center gap-3 rounded-md bg-surface-subtle/60 px-3 py-2"
                    >
                      <Avatar name={adv.name} initials={adv.initials} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink-primary truncate">{adv.name}</p>
                        <p className="text-xs text-ink-muted">{adv.role}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Schedule Event Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Event"
        description="Add a hearing, filing deadline, client conference, or order watch to the chambers calendar."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="schedule-event-form">
              Save Event
            </Button>
          </>
        }
      >
        <form id="schedule-event-form" onSubmit={handleCreateEvent} className="space-y-4">
          <Input
            label="Event Title"
            placeholder="e.g., Mentioning — Urgent Interim Stay Application"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError('');
            }}
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Event Type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as CalendarEventType)}
              options={ALL_EVENT_TYPES.map((t) => ({ value: t, label: EVENT_TYPE_META[t].label }))}
            />
            <Input
              label="Date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label="End Time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Linked Matter"
              value={matterId}
              onChange={(e) => {
                const nextId = e.target.value as MatterId;
                setMatterId(nextId);
                const m = getMatterById(nextId);
                setLocation(`${m.courtHall}, ${m.court}`);
              }}
              options={MATTERS.map((m) => ({
                value: m.id,
                label: `${m.id} · ${m.shortTitle}`,
              }))}
            />
            <Select
              label="Lead Counsel"
              value={advocateId}
              onChange={(e) => setAdvocateId(e.target.value as AdvocateId)}
              options={TEAM.map((a) => ({
                value: a.id,
                label: `${a.shortName} (${a.role})`,
              }))}
            />
          </div>

          <Input
            label="Location / Court Hall"
            placeholder="e.g., Court No. 14, High Court of Delhi"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <Textarea
            label="Notes"
            placeholder="Key filing items, Coram instructions, or briefing agenda…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {formError && <p className="text-xs font-medium text-rose-status">{formError}</p>}
        </form>
      </Modal>
    </div>
  );
}
