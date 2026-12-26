import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Gavel,
  LayoutGrid,
  List,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  DOCUMENTS,
  HEARING_SCHEDULE,
  TEAM_BY_ID,
  formatCNR,
  type HearingBucket,
  type HearingPurpose,
  type HearingScheduleEntry,
} from '@/data';
import { useAppState } from '@/context';
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  copyToClipboard,
  formatRelativeDay,
  formatShortDate,
} from '@/lib';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  SearchInput,
  Select,
  StatusBadge,
  Tabs,
  type BadgeTone,
  type TabItem,
} from '@/components/ui';

type FilterTab = 'all' | HearingBucket;
type ViewMode = 'list' | 'grid';

const PURPOSE_TONE: Record<HearingPurpose, BadgeTone> = {
  'Final Arguments': 'accent',
  'Final Disposal': 'emerald',
  Admission: 'indigo',
  'Framing of Issues': 'indigo',
  'Evidence / Cross-Examination': 'amber',
  'Interim Relief': 'rose',
  'Pronouncement of Orders': 'emerald',
  'Notice / Service Report': 'neutral',
  'Compliance / Directions': 'neutral',
  Mentioning: 'amber',
};

function triggerTextDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function HearingsScheduleView() {
  const shouldReduceMotion = useReducedMotion();
  const { navigate, openMatterDrawer, openAskAI, toast } = useAppState();

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [courtFilter, setCourtFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedOrderHearing, setSelectedOrderHearing] = useState<HearingScheduleEntry | null>(null);

  const courts = useMemo(() => {
    const unique = Array.from(new Set(HEARING_SCHEDULE.map((h) => h.court)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, []);

  const searchFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HEARING_SCHEDULE.filter((entry) => {
      if (courtFilter !== 'all' && entry.court !== courtFilter) return false;
      if (!q) return true;
      const formatted = formatCNR(entry.cnr).toLowerCase();
      return (
        entry.caseTitle.toLowerCase().includes(q) ||
        entry.filingNumber.toLowerCase().includes(q) ||
        entry.cnr.toLowerCase().includes(q) ||
        formatted.includes(q) ||
        entry.court.toLowerCase().includes(q) ||
        entry.courtHall.toLowerCase().includes(q) ||
        entry.coram.toLowerCase().includes(q) ||
        entry.purpose.toLowerCase().includes(q)
      );
    });
  }, [search, courtFilter]);

  const tabItems: TabItem<FilterTab>[] = useMemo(() => {
    const todayCount = searchFiltered.filter((e) => e.bucket === 'today').length;
    const upcomingCount = searchFiltered.filter((e) => e.bucket === 'upcoming').length;
    const pastCount = searchFiltered.filter((e) => e.bucket === 'past').length;
    return [
      { id: 'all', label: 'All', count: searchFiltered.length },
      { id: 'today', label: 'Today', count: todayCount },
      { id: 'upcoming', label: 'Upcoming', count: upcomingCount },
      { id: 'past', label: 'Past', count: pastCount },
    ];
  }, [searchFiltered]);

  const filteredEntries = useMemo(() => {
    const subset =
      activeTab === 'all' ? searchFiltered : searchFiltered.filter((e) => e.bucket === activeTab);
    return [...subset].sort((a, b) => {
      if (activeTab === 'past') return b.date.localeCompare(a.date);
      const bucketOrder: Record<HearingBucket, number> = { today: 0, upcoming: 1, past: 2 };
      if (bucketOrder[a.bucket] !== bucketOrder[b.bucket]) {
        return bucketOrder[a.bucket] - bucketOrder[b.bucket];
      }
      if (a.bucket === 'past') return b.date.localeCompare(a.date);
      return a.date.localeCompare(b.date);
    });
  }, [activeTab, searchFiltered]);

  const summaryStats = useMemo(() => {
    const today = HEARING_SCHEDULE.filter((h) => h.bucket === 'today').length;
    const upcoming = HEARING_SCHEDULE.filter((h) => h.bucket === 'upcoming').length;
    const orders = HEARING_SCHEDULE.filter((h) => Boolean(h.orderPdfDocId || h.orderSummary)).length;
    return { today, upcoming, orders };
  }, []);

  const linkedOrderDoc = useMemo(() => {
    if (!selectedOrderHearing?.orderPdfDocId) return null;
    return DOCUMENTS.find((d) => d.id === selectedOrderHearing.orderPdfDocId) ?? null;
  }, [selectedOrderHearing]);

  const handleCopyCNR = async (entry: HearingScheduleEntry) => {
    const ok = await copyToClipboard(entry.cnr);
    if (ok) {
      setCopiedId(entry.id);
      toast({
        title: 'CNR copied',
        description: `${entry.cnr} copied to clipboard`,
        variant: 'success',
        duration: 2400,
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1600);
    }
  };

  const handleOpenPrepWorkspace = () => {
    navigate('hearings-workspace');
  };

  const handleDownloadSyntheticOrder = (entry: HearingScheduleEntry) => {
    const text = [
      `${entry.court.toUpperCase()}`,
      `${entry.courtHall} · Coram: ${entry.coram}`,
      `Matter: ${entry.caseTitle}`,
      `Filing No.: ${entry.filingNumber} | CNR: ${formatCNR(entry.cnr)}`,
      `Date of Hearing: ${formatShortDate(entry.date)} (${entry.time})`,
      `Purpose: ${entry.purpose}`,
      `Status: ${entry.status}`,
      '',
      '--- SYNTHETIC ORDER SUMMARY (DEMO DATA) ---',
      entry.orderSummary ?? 'Order text summary unavailable in this synthetic demo record.',
      '',
      'Note: Illustrative sample generated for Legixo Chambers demo workspace.',
    ].join('\n');
    const safeName = entry.filingNumber.replace(/[^A-Za-z0-9]+/g, '_');
    triggerTextDownload(`${safeName}_Order_${entry.date}.txt`, text);
    toast({
      title: 'Order summary downloaded',
      description: `${entry.filingNumber} (${formatShortDate(entry.date)})`,
      variant: 'success',
    });
  };

  const clearFilters = () => {
    setSearch('');
    setCourtFilter('all');
    setActiveTab('all');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
            Hearing Schedule
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track today&apos;s listings, upcoming hearing dates, and uploaded court orders across forums.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-3 rounded-lg border border-subtle bg-surface px-3 py-1.5 text-xs text-ink-secondary md:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              <span className="tabular-nums font-medium text-ink-primary">{summaryStats.today}</span>
              today
            </span>
            <span className="h-3 w-px bg-subtle" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <span className="tabular-nums font-medium text-ink-primary">{summaryStats.upcoming}</span>
              upcoming
            </span>
            <span className="h-3 w-px bg-subtle" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <span className="tabular-nums font-medium text-ink-primary">{summaryStats.orders}</span>
              orders
            </span>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenPrepWorkspace}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Hearing Workspace
          </Button>
        </div>
      </div>

      {/* Tabs + Controls */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs<FilterTab>
            items={tabItems}
            value={activeTab}
            onChange={setActiveTab}
            variant="underline"
            layoutId="hearings-schedule-tabs"
          />

          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search case, CNR, court, judge…"
              containerClassName="w-full sm:w-64"
            />
            <Select
              aria-label="Filter by court"
              value={courtFilter}
              onChange={(e) => setCourtFilter(e.target.value)}
              containerClassName="w-full sm:w-48"
              options={[
                { value: 'all', label: 'All Courts & Tribunals' },
                ...courts.map((c) => ({ value: c, label: c })),
              ]}
            />
            <div
              role="group"
              aria-label="View layout"
              className="inline-flex items-center rounded-md border border-subtle bg-surface-subtle p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                aria-label="List view"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded text-ink-secondary transition-colors hover:text-ink-primary"
              >
                {viewMode === 'list' && (
                  <motion.span
                    layoutId="schedule-view-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded bg-surface border border-subtle shadow-subtle"
                    aria-hidden="true"
                  />
                )}
                <List className={`relative z-10 h-3.5 w-3.5 ${viewMode === 'list' ? 'text-ink-primary' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded text-ink-secondary transition-colors hover:text-ink-primary"
              >
                {viewMode === 'grid' && (
                  <motion.span
                    layoutId="schedule-view-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded bg-surface border border-subtle shadow-subtle"
                    aria-hidden="true"
                  />
                )}
                <LayoutGrid className={`relative z-10 h-3.5 w-3.5 ${viewMode === 'grid' ? 'text-ink-primary' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <AnimatePresence mode="wait" initial={false}>
        {filteredEntries.length === 0 ? (
          <motion.div
            key="empty"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          >
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No matching hearings found"
              description="Adjust your search query, court filter, or date tab to view scheduled and past hearings."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          </motion.div>
        ) : viewMode === 'list' ? (
          <motion.div
            key={`list-${activeTab}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="overflow-hidden rounded-lg border border-subtle bg-surface"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-subtle bg-surface-subtle/60 text-[11px] font-medium text-ink-muted">
                    <th className="py-2.5 pl-4 pr-3 font-medium">Date &amp; Time</th>
                    <th className="px-3 py-2.5 font-medium">Case &amp; Filing No.</th>
                    <th className="px-3 py-2.5 font-medium">Court &amp; Coram</th>
                    <th className="px-3 py-2.5 font-medium">Purpose</th>
                    <th className="px-3 py-2.5 font-medium">Order / Status</th>
                    <th className="py-2.5 pl-3 pr-4 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {filteredEntries.map((entry) => {
                    const hasOrder = Boolean(entry.orderPdfDocId || entry.orderSummary);
                    const advocate = TEAM_BY_ID[entry.advocateId];
                    return (
                      <tr
                        key={entry.id}
                        className="group transition-colors duration-150 hover:bg-surface-hover/50"
                      >
                        {/* Date & Time */}
                        <td className="whitespace-nowrap py-3.5 pl-4 pr-3 align-top">
                          <div className="text-sm font-medium text-ink-primary tabular-nums">
                            {formatShortDate(entry.date)}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{entry.time}</span>
                          </div>
                          <div className="mt-1">
                            <Badge
                              tone={entry.bucket === 'today' ? 'accent' : 'neutral'}
                              size="xs"
                            >
                              {formatRelativeDay(entry.date)}
                            </Badge>
                          </div>
                        </td>

                        {/* Case & Filing No. */}
                        <td className="max-w-[280px] px-3 py-3.5 align-top">
                          <button
                            type="button"
                            onClick={() => openMatterDrawer(entry.matterId)}
                            className="text-left text-sm font-medium leading-snug text-ink-primary transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded"
                          >
                            {entry.caseTitle}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
                              {entry.filingNumber}
                            </span>
                            <span className="text-ink-muted" aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => handleCopyCNR(entry)}
                              title={`Copy raw CNR ${entry.cnr}`}
                              className="inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[11px] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary tabular-nums"
                            >
                              <span>{formatCNR(entry.cnr)}</span>
                              {copiedId === entry.id ? (
                                <Check className="h-3 w-3 text-emerald-status" />
                              ) : (
                                <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                              )}
                            </button>
                          </div>
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                            <Avatar name={advocate.name} initials={advocate.initials} size="xs" />
                            <span>{advocate.shortName}</span>
                          </div>
                        </td>

                        {/* Court & Coram */}
                        <td className="max-w-[240px] px-3 py-3.5 align-top">
                          <div className="flex items-start gap-1.5 text-sm font-medium text-ink-primary">
                            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                            <span className="leading-snug">{entry.court}</span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 pl-5 text-xs text-ink-secondary">
                            <span>{entry.courtHall}</span>
                            {typeof entry.itemNo === 'number' && (
                              <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-primary tabular-nums">
                                Item #{entry.itemNo}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 pl-5 text-xs leading-relaxed text-ink-muted line-clamp-2">
                            {entry.coram}
                          </p>
                        </td>

                        {/* Purpose */}
                        <td className="whitespace-nowrap px-3 py-3.5 align-top">
                          <div className="flex flex-col items-start gap-1.5">
                            <Badge tone={PURPOSE_TONE[entry.purpose]} size="sm">
                              {entry.purpose}
                            </Badge>
                            <span className="text-[11px] text-ink-muted">
                              {entry.listType} List
                            </span>
                          </div>
                        </td>

                        {/* Order / Status */}
                        <td className="whitespace-nowrap px-3 py-3.5 align-top">
                          <div className="flex flex-col items-start gap-1.5">
                            <StatusBadge status={entry.status} size="sm" />
                            {hasOrder ? (
                              <button
                                type="button"
                                onClick={() => setSelectedOrderHearing(entry)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-accent transition-colors hover:border-accent/40 hover:bg-accent-soft"
                              >
                                <FileText className="h-3 w-3 shrink-0" />
                                <span>{entry.orderPdfDocId ? 'Order PDF' : 'Order Summary'}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-ink-muted">No order yet</span>
                            )}
                          </div>
                        </td>

                        {/* Action */}
                        <td className="whitespace-nowrap py-3.5 pl-3 pr-4 text-right align-top">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={handleOpenPrepWorkspace}
                            rightIcon={<ArrowRight className="h-3 w-3" />}
                          >
                            Prep Workspace
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`grid-${activeTab}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {filteredEntries.map((entry) => {
              const hasOrder = Boolean(entry.orderPdfDocId || entry.orderSummary);
              const advocate = TEAM_BY_ID[entry.advocateId];
              return (
                <motion.div
                  key={entry.id}
                  whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                  transition={{ duration: 0.15 }}
                >
                  <Card className="flex h-full flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={entry.bucket === 'today' ? 'accent' : 'neutral'} size="xs">
                            {formatShortDate(entry.date)}
                          </Badge>
                          <span className="text-xs text-ink-muted tabular-nums">{entry.time}</span>
                        </div>
                        <StatusBadge status={entry.status} size="xs" />
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => openMatterDrawer(entry.matterId)}
                          className="text-left text-sm font-semibold leading-snug text-ink-primary transition-colors hover:text-accent"
                        >
                          {entry.caseTitle}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
                            {entry.filingNumber}
                          </span>
                          <span className="text-ink-muted" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCNR(entry)}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-ink-primary tabular-nums"
                          >
                            <span>{formatCNR(entry.cnr)}</span>
                            {copiedId === entry.id ? (
                              <Check className="h-3 w-3 text-emerald-status" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 rounded-md bg-surface-subtle/70 p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-ink-primary">
                            <Gavel className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                            <span className="truncate">{entry.court}</span>
                          </span>
                          {typeof entry.itemNo === 'number' && (
                            <span className="shrink-0 font-mono text-[10px] font-medium text-ink-secondary tabular-nums">
                              Item #{entry.itemNo}
                            </span>
                          )}
                        </div>
                        <div className="pl-5 text-ink-secondary">{entry.courtHall}</div>
                        <div className="pl-5 text-ink-muted line-clamp-1">{entry.coram}</div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={PURPOSE_TONE[entry.purpose]} size="xs">
                          {entry.purpose}
                        </Badge>
                        {hasOrder && (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderHearing(entry)}
                            className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent transition-opacity hover:opacity-85"
                          >
                            <FileText className="h-3 w-3" />
                            {entry.orderPdfDocId ? 'Order PDF' : 'Order Summary'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-subtle pt-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={advocate.name} initials={advocate.initials} size="xs" />
                        <span className="truncate text-xs text-ink-secondary">{advocate.shortName}</span>
                      </div>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={handleOpenPrepWorkspace}
                        rightIcon={<ArrowRight className="h-3 w-3" />}
                      >
                        Prep Workspace
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order Preview Drawer */}
      <Drawer
        open={selectedOrderHearing !== null}
        onClose={() => setSelectedOrderHearing(null)}
        size="lg"
        title={selectedOrderHearing ? `Order Preview · ${selectedOrderHearing.filingNumber}` : 'Order Preview'}
        description={
          selectedOrderHearing
            ? `${selectedOrderHearing.court} · ${formatShortDate(selectedOrderHearing.date)}`
            : undefined
        }
        footer={
          selectedOrderHearing ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                onClick={() => {
                  const id = selectedOrderHearing.matterId;
                  setSelectedOrderHearing(null);
                  openMatterDrawer(id);
                }}
              >
                Open Matter
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const target = selectedOrderHearing;
                    setSelectedOrderHearing(null);
                    openAskAI({
                      matterId: target.matterId,
                      matterTitle: target.caseTitle,
                      initialPrompt: `Explain the key operative directions and next compliance steps from the order dated ${formatShortDate(target.date)} in ${target.filingNumber}.`,
                    });
                  }}
                >
                  Ask AI
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => handleDownloadSyntheticOrder(selectedOrderHearing)}
                >
                  Download Summary
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedOrderHearing && (
          <div className="space-y-5">
            <div className="rounded-lg border border-subtle bg-surface-subtle/60 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={selectedOrderHearing.status} size="sm" />
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  CNR: {formatCNR(selectedOrderHearing.cnr)}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-ink-primary leading-snug">
                {selectedOrderHearing.caseTitle}
              </h3>
              <div className="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-ink-muted">Court Hall: </span>
                  <span className="font-medium text-ink-primary">{selectedOrderHearing.courtHall}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Date &amp; Time: </span>
                  <span className="font-medium text-ink-primary tabular-nums">
                    {formatShortDate(selectedOrderHearing.date)} · {selectedOrderHearing.time}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-ink-muted">Coram: </span>
                  <span className="font-medium text-ink-primary">{selectedOrderHearing.coram}</span>
                </div>
              </div>
            </div>

            {/* Synthetic Court Order Paper Sheet */}
            <div className="rounded-lg border border-subtle bg-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-subtle pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                  <Scale className="h-4 w-4 text-accent" />
                  <span>Record of Proceedings (Synthetic Extract)</span>
                </div>
                {linkedOrderDoc && (
                  <Badge tone="neutral" size="xs" mono>
                    {linkedOrderDoc.sizeLabel} · {linkedOrderDoc.format}
                  </Badge>
                )}
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-ink-primary">
                <p className="font-medium text-ink-secondary">
                  {selectedOrderHearing.court} — {selectedOrderHearing.courtHall}
                </p>
                <p>
                  {selectedOrderHearing.orderSummary ??
                    'Arguments heard in part. Registry directed to list the matter on the notified date for further directions.'}
                </p>
                <div className="rounded-md bg-surface-subtle/70 p-3 text-xs text-ink-secondary space-y-1">
                  <div className="font-medium text-ink-primary">Operative Filing Details</div>
                  <p>
                    Counsel appearing: {TEAM_BY_ID[selectedOrderHearing.advocateId].name} (
                    {TEAM_BY_ID[selectedOrderHearing.advocateId].barEnrollmentId})
                  </p>
                  <p>
                    Purpose recorded: {selectedOrderHearing.purpose} ({selectedOrderHearing.listType} List)
                  </p>
                  {linkedOrderDoc && (
                    <p className="font-mono text-[11px] text-ink-muted">
                      Vault file: {linkedOrderDoc.name}
                    </p>
                  )}
                </div>
              </div>

              <p className="border-t border-subtle pt-3 text-[11px] text-ink-muted">
                Sample demo order summary — verify certified copies from the official court registry before filing.
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
