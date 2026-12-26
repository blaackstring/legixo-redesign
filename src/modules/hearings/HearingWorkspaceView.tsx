import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  Gavel,
  LayoutGrid,
  List,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  HEARING_WORKSPACES,
  MATTERS,
  MATTERS_BY_ID,
  TEAM_BY_ID,
  formatCNR,
  type AdvocateId,
  type HearingPurpose,
  type HearingWorkspace,
  type MatterId,
  type ReadinessBreakdown,
  type WorkspaceChecklistItem,
} from '@/data';
import { useAppState } from '@/context';
import { EASE_OUT_EXPO, SPRING_SNAPPY, formatRelativeDay, formatShortDate } from '@/lib';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  Textarea,
  type BadgeTone,
} from '@/components/ui';

type WorkspaceStatus = 'Upcoming' | 'In Progress' | 'Finished';
type StatusFilter = 'all' | WorkspaceStatus;
type ViewMode = 'grid' | 'list';

interface WorkspaceItem extends HearingWorkspace {
  status: WorkspaceStatus;
}

const CATEGORY_LABELS: Array<{ key: keyof ReadinessBreakdown; label: string }> = [
  { key: 'briefs', label: 'Briefs' },
  { key: 'casePoints', label: 'Case Points' },
  { key: 'documents', label: 'Documents' },
  { key: 'authorities', label: 'Authorities' },
  { key: 'witnesses', label: 'Witnesses' },
];

const PURPOSE_OPTIONS: HearingPurpose[] = [
  'Admission',
  'Final Arguments',
  'Framing of Issues',
  'Evidence / Cross-Examination',
  'Interim Relief',
  'Pronouncement of Orders',
  'Notice / Service Report',
  'Final Disposal',
  'Compliance / Directions',
  'Mentioning',
];

function deriveInitialStatus(ws: HearingWorkspace): WorkspaceStatus {
  if (ws.hearingDate < '2026-12-26') return 'Finished';
  if (ws.hearingDate === '2026-12-26') return 'In Progress';
  return 'Upcoming';
}

function getStatusBadgeTone(status: WorkspaceStatus): BadgeTone {
  if (status === 'Finished') return 'emerald';
  if (status === 'In Progress') return 'accent';
  return 'neutral';
}

function getScoreTone(score: number): BadgeTone {
  if (score >= 80) return 'emerald';
  if (score >= 60) return 'amber';
  return 'rose';
}

export function HearingWorkspaceView() {
  const shouldReduceMotion = useReducedMotion();
  const { openMatterDrawer, openAskAI, toast } = useAppState();

  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>(() =>
    HEARING_WORKSPACES.map((ws) => ({
      ...ws,
      status: deriveInitialStatus(ws),
    }))
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<keyof ReadinessBreakdown>('briefs');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [formMatterId, setFormMatterId] = useState<MatterId>('MAT-009');
  const [formDate, setFormDate] = useState('2027-01-04');
  const [formPurpose, setFormPurpose] = useState<HearingPurpose>('Final Arguments');
  const [formSummary, setFormSummary] = useState('');
  const [formRiskNote, setFormRiskNote] = useState('');

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? null,
    [workspaces, activeWorkspaceId]
  );

  const filteredWorkspaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaces.filter((ws) => {
      if (statusFilter !== 'all' && ws.status !== statusFilter) return false;
      if (!q) return true;
      const matter = MATTERS_BY_ID[ws.matterId];
      return (
        matter.title.toLowerCase().includes(q) ||
        matter.filingNumber.toLowerCase().includes(q) ||
        ws.clientName.toLowerCase().includes(q) ||
        ws.defendantName.toLowerCase().includes(q) ||
        ws.court.toLowerCase().includes(q) ||
        ws.coram.toLowerCase().includes(q) ||
        ws.purpose.toLowerCase().includes(q)
      );
    });
  }, [workspaces, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = workspaces.length;
    const upcoming = workspaces.filter((w) => w.status === 'Upcoming').length;
    const inProgress = workspaces.filter((w) => w.status === 'In Progress').length;
    const finished = workspaces.filter((w) => w.status === 'Finished').length;
    return { total, upcoming, inProgress, finished };
  }, [workspaces]);

  const handleToggleChecklistItem = (workspaceId: string, itemId: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) => {
        if (ws.id !== workspaceId) return ws;
        const nextChecklist = ws.checklist.map((item) =>
          item.id === itemId ? { ...item, done: !item.done } : item
        );
        const allDone = nextChecklist.length > 0 && nextChecklist.every((c) => c.done);
        const nextStatus: WorkspaceStatus = allDone
          ? 'Finished'
          : ws.status === 'Finished'
            ? 'In Progress'
            : ws.status;
        if (allDone && !ws.checklist.every((c) => c.done)) {
          toast({
            title: 'Preparation checklist completed',
            description: `${MATTERS_BY_ID[ws.matterId].filingNumber} — all items checked off.`,
            variant: 'success',
          });
        }
        return {
          ...ws,
          checklist: nextChecklist,
          status: nextStatus,
          lastUpdatedAt: '2026-12-26 Just now',
        };
      })
    );
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newItemLabel.trim()) return;
    const itemId = `CHK-${Date.now()}`;
    const ownerId: AdvocateId = activeWorkspace.clientCounselId;
    const newItem: WorkspaceChecklistItem = {
      id: itemId,
      label: newItemLabel.trim(),
      category: newItemCategory,
      done: false,
      ownerId,
    };
    setWorkspaces((prev) =>
      prev.map((ws) => {
        if (ws.id !== activeWorkspace.id) return ws;
        return {
          ...ws,
          checklist: [...ws.checklist, newItem],
          status: ws.status === 'Finished' ? 'In Progress' : ws.status,
          lastUpdatedAt: '2026-12-26 Just now',
        };
      })
    );
    setNewItemLabel('');
    toast({
      title: 'Checklist item added',
      variant: 'info',
      duration: 2400,
    });
  };

  const handleStatusChange = (workspaceId: string, nextStatus: WorkspaceStatus) => {
    setWorkspaces((prev) =>
      prev.map((ws) => (ws.id === workspaceId ? { ...ws, status: nextStatus } : ws))
    );
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const matter = MATTERS_BY_ID[formMatterId];
    const id = `WS-${String(workspaces.length + 1).padStart(3, '0')}`;
    const initialChecklist: WorkspaceChecklistItem[] = [
      {
        id: `${id}-C1`,
        label: `Confirm filing bundle & annexures for ${matter.filingNumber}`,
        category: 'documents',
        done: true,
        ownerId: matter.leadAdvocateId,
      },
      {
        id: `${id}-C2`,
        label: 'Finalize oral argument synopsis & key dates',
        category: 'briefs',
        done: false,
        ownerId: matter.leadAdvocateId,
      },
      {
        id: `${id}-C3`,
        label: 'Review verified Case Points & precedents',
        category: 'casePoints',
        done: false,
        ownerId: matter.leadAdvocateId,
      },
      {
        id: `${id}-C4`,
        label: 'Tab governing authorities for Coram',
        category: 'authorities',
        done: false,
        ownerId: matter.leadAdvocateId,
      },
      {
        id: `${id}-C5`,
        label: 'Confirm client / witness standby availability',
        category: 'witnesses',
        done: false,
        ownerId: matter.leadAdvocateId,
      },
    ];
    const created: WorkspaceItem = {
      id,
      matterId: matter.id,
      hearingDate: formDate,
      relativeDateLabel: formatRelativeDay(formDate),
      court: matter.court,
      courtHall: matter.courtHall,
      coram: matter.coram,
      purpose: formPurpose,
      readinessScore: 0,
      breakdown: { briefs: 0, casePoints: 0, documents: 0, authorities: 0, witnesses: 0 },
      clientName: matter.petitioner,
      clientCounselId: matter.leadAdvocateId,
      defendantName: matter.respondent,
      defendantCounsel: matter.opposingCounsel,
      briefSummary:
        formSummary.trim() ||
        `Structured preparation workspace for ${formPurpose} listing before ${matter.courtHall}.`,
      keyRiskNote:
        formRiskNote.trim() ||
        'Confirm advance service receipt and updated index before matter is called.',
      checklist: initialChecklist,
      lastUpdatedAt: '2026-12-26 Just now',
      status: formDate === '2026-12-26' ? 'In Progress' : 'Upcoming',
    };
    setWorkspaces((prev) => [created, ...prev]);
    setCreateOpen(false);
    setFormSummary('');
    setFormRiskNote('');
    setActiveWorkspaceId(created.id);
    toast({
      title: 'Hearing workspace created',
      description: `${matter.filingNumber} (${formatShortDate(formDate)}) is ready for preparation.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink-primary leading-tight">
            Hearing Workspace
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Counsel assignments, hearing briefs, and pre-hearing preparation checklists.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => setCreateOpen(true)}
        >
          Create Hearing Workspace
        </Button>
      </div>

      {/* Calm Status Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`rounded-xl border px-5 py-4 text-left transition-colors ${
            statusFilter === 'all'
              ? 'border-strong bg-surface-subtle/60'
              : 'border-subtle bg-surface hover:border-strong'
          }`}
        >
          <div className="text-xs font-medium text-ink-muted">Total Workspaces</div>
          <div className="mt-2 font-mono text-2xl font-medium text-ink-primary tabular-nums leading-none">
            {metrics.total}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'Upcoming' ? 'all' : 'Upcoming')}
          className={`rounded-xl border px-5 py-4 text-left transition-colors ${
            statusFilter === 'Upcoming'
              ? 'border-strong bg-surface-subtle/60'
              : 'border-subtle bg-surface hover:border-strong'
          }`}
        >
          <div className="text-xs font-medium text-ink-muted">Upcoming</div>
          <div className="mt-2 font-mono text-2xl font-medium text-ink-primary tabular-nums leading-none">
            {metrics.upcoming}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'In Progress' ? 'all' : 'In Progress')}
          className={`rounded-xl border px-5 py-4 text-left transition-colors ${
            statusFilter === 'In Progress'
              ? 'border-strong bg-surface-subtle/60'
              : 'border-subtle bg-surface hover:border-strong'
          }`}
        >
          <div className="text-xs font-medium text-ink-muted">In Progress</div>
          <div className="mt-2 font-mono text-2xl font-medium text-accent tabular-nums leading-none">
            {metrics.inProgress}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'Finished' ? 'all' : 'Finished')}
          className={`rounded-xl border px-5 py-4 text-left transition-colors ${
            statusFilter === 'Finished'
              ? 'border-strong bg-surface-subtle/60'
              : 'border-subtle bg-surface hover:border-strong'
          }`}
        >
          <div className="text-xs font-medium text-ink-muted">Finished</div>
          <div className="mt-2 font-mono text-2xl font-medium text-emerald-status tabular-nums leading-none">
            {metrics.finished}
          </div>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search matter, client, opposing counsel, court…"
            containerClassName="w-full sm:w-80"
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            containerClassName="min-w-[152px] sm:w-44"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Upcoming', label: 'Upcoming' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Finished', label: 'Finished' },
            ]}
          />
        </div>

        <div
          role="group"
          aria-label="Workspace view layout"
          className="inline-flex self-start items-center rounded-md border border-subtle bg-surface-subtle p-0.5 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            aria-label="Grid view"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded text-ink-secondary hover:text-ink-primary"
          >
            {viewMode === 'grid' && (
              <motion.span
                layoutId="workspace-view-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded bg-surface border border-subtle shadow-subtle"
                aria-hidden="true"
              />
            )}
            <LayoutGrid className={`relative z-10 h-3.5 w-3.5 ${viewMode === 'grid' ? 'text-ink-primary' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            aria-label="List view"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded text-ink-secondary hover:text-ink-primary"
          >
            {viewMode === 'list' && (
              <motion.span
                layoutId="workspace-view-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded bg-surface border border-subtle shadow-subtle"
                aria-hidden="true"
              />
            )}
            <List className={`relative z-10 h-3.5 w-3.5 ${viewMode === 'list' ? 'text-ink-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* Cards / Table */}
      <AnimatePresence mode="wait" initial={false}>
        {filteredWorkspaces.length === 0 ? (
          <motion.div
            key="empty"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          >
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No hearing workspaces match these filters"
              description="Try clearing your status filter or create a new hearing workspace."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </motion.div>
        ) : viewMode === 'grid' ? (
          <motion.div
            key="ws-grid"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-2"
          >
            {filteredWorkspaces.map((ws) => {
              const matter = MATTERS_BY_ID[ws.matterId];
              const clientCounsel = TEAM_BY_ID[ws.clientCounselId];
              const doneCount = ws.checklist.filter((c) => c.done).length;
              return (
                <Card key={ws.id} className="flex h-full flex-col gap-5">
                  {/* Top row */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getStatusBadgeTone(ws.status)} size="xs" dot>
                        {ws.status}
                      </Badge>
                      <Badge
                        tone={ws.hearingDate === '2026-12-26' ? 'amber' : 'neutral'}
                        size="xs"
                      >
                        {ws.relativeDateLabel}
                      </Badge>
                      <Badge tone="outline" size="xs">
                        {ws.purpose}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Badge tone={getScoreTone(ws.readinessScore)} size="xs" mono>
                        Readiness {ws.readinessScore}/100
                      </Badge>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {formatShortDate(ws.hearingDate)}
                      </span>
                    </div>
                  </div>

                  {/* Matter title + Court */}
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => openMatterDrawer(ws.matterId)}
                      className="text-left text-[15px] font-semibold leading-snug text-ink-primary transition-colors hover:text-accent"
                    >
                      {matter.title}
                    </button>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span className="font-mono font-medium text-ink-secondary tabular-nums">
                        {matter.filingNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Gavel className="h-3 w-3 shrink-0" />
                        {ws.court} ({ws.courtHall})
                      </span>
                    </div>
                  </div>

                  {/* Brief summary */}
                  <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                    {ws.briefSummary}
                  </p>

                  {/* Counsel & Party Rows */}
                  <div className="space-y-3 border-t border-subtle pt-4 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={clientCounsel.name} initials={clientCounsel.initials} size="xs" />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink-primary">{clientCounsel.name}</div>
                          <div className="truncate text-[11px] text-ink-muted">
                            Client Counsel · {ws.clientName}
                          </div>
                        </div>
                      </div>
                      <Badge tone="neutral" size="xs">Our Side</Badge>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={ws.defendantCounsel} size="xs" tone="slate" />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink-primary">{ws.defendantCounsel}</div>
                          <div className="truncate text-[11px] text-ink-muted">
                            Opposing Counsel · {ws.defendantName}
                          </div>
                        </div>
                      </div>
                      <Badge tone="outline" size="xs">Respondent</Badge>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-subtle pt-4">
                    <span className="text-xs text-ink-muted tabular-nums">
                      {doneCount} of {ws.checklist.length} tasks done
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => openMatterDrawer(ws.matterId)}
                      >
                        Matter
                      </Button>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => setActiveWorkspaceId(ws.id)}
                      >
                        Open Workspace
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="ws-list"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="overflow-hidden rounded-xl border border-subtle bg-surface shadow-subtle"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-subtle bg-surface-subtle/50 text-[11px] font-medium text-ink-muted">
                    <th className="py-3 pl-5 pr-3 font-medium">Matter &amp; Date</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Readiness</th>
                    <th className="px-3 py-3 font-medium">Purpose &amp; Court</th>
                    <th className="px-3 py-3 font-medium">Counsel</th>
                    <th className="px-3 py-3 font-medium">Checklist</th>
                    <th className="py-3 pl-3 pr-5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {filteredWorkspaces.map((ws) => {
                    const matter = MATTERS_BY_ID[ws.matterId];
                    const counsel = TEAM_BY_ID[ws.clientCounselId];
                    const done = ws.checklist.filter((c) => c.done).length;
                    return (
                      <tr key={ws.id} className="transition-colors hover:bg-surface-hover/40">
                        <td className="py-4 pl-5 pr-3 align-top">
                          <button
                            type="button"
                            onClick={() => openMatterDrawer(ws.matterId)}
                            className="text-left text-sm font-medium text-ink-primary hover:text-accent"
                          >
                            {matter.shortTitle}
                          </button>
                          <div className="mt-1 text-xs text-ink-muted tabular-nums">
                            {formatShortDate(ws.hearingDate)} · {ws.relativeDateLabel}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                            {matter.filingNumber}
                          </div>
                        </td>
                        <td className="px-3 py-4 align-top">
                          <Badge tone={getStatusBadgeTone(ws.status)} size="xs" dot>
                            {ws.status}
                          </Badge>
                        </td>
                        <td className="px-3 py-4 align-top">
                          <Badge tone={getScoreTone(ws.readinessScore)} size="xs" mono>
                            {ws.readinessScore}/100
                          </Badge>
                        </td>
                        <td className="px-3 py-4 align-top text-xs">
                          <div className="font-medium text-ink-primary">{ws.purpose}</div>
                          <div className="mt-0.5 text-ink-muted">
                            {ws.court} · {ws.courtHall}
                          </div>
                        </td>
                        <td className="px-3 py-4 align-top text-xs">
                          <div className="flex items-center gap-2">
                            <Avatar name={counsel.name} initials={counsel.initials} size="xs" />
                            <span className="font-medium text-ink-primary">{counsel.shortName}</span>
                          </div>
                          <div className="mt-1 text-ink-muted">vs. {ws.defendantCounsel}</div>
                        </td>
                        <td className="px-3 py-4 align-top text-xs font-medium text-ink-secondary tabular-nums">
                          {done}/{ws.checklist.length} done
                        </td>
                        <td className="py-4 pl-3 pr-5 text-right align-top">
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => setActiveWorkspaceId(ws.id)}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Preparation Drawer */}
      <Drawer
        open={activeWorkspace !== null}
        onClose={() => setActiveWorkspaceId(null)}
        size="lg"
        title={
          activeWorkspace
            ? `Preparation Workspace · ${MATTERS_BY_ID[activeWorkspace.matterId].filingNumber}`
            : 'Preparation Workspace'
        }
        description={
          activeWorkspace
            ? `${activeWorkspace.court} (${activeWorkspace.courtHall}) · ${activeWorkspace.relativeDateLabel}`
            : undefined
        }
        footer={
          activeWorkspace ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                onClick={() => {
                  const id = activeWorkspace.matterId;
                  setActiveWorkspaceId(null);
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
                    const ws = activeWorkspace;
                    const matter = MATTERS_BY_ID[ws.matterId];
                    const remaining = ws.checklist.filter((c) => !c.done).map((c) => c.label);
                    setActiveWorkspaceId(null);
                    openAskAI({
                      matterId: ws.matterId,
                      matterTitle: matter.title,
                      initialPrompt:
                        remaining.length > 0
                          ? `Help me close the remaining hearing prep items for ${matter.filingNumber}: ${remaining.join('; ')}.`
                          : `Draft a crisp 60-second oral opening for ${matter.filingNumber}.`,
                    });
                  }}
                >
                  Ask AI
                </Button>
                <Button variant="primary" size="sm" onClick={() => setActiveWorkspaceId(null)}>
                  Done
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        {activeWorkspace && (
          <div className="space-y-6">
            {/* Matter Header */}
            <div className="rounded-xl border border-subtle bg-surface-subtle/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink-primary leading-snug">
                    {MATTERS_BY_ID[activeWorkspace.matterId].title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                    {formatCNR(MATTERS_BY_ID[activeWorkspace.matterId].cnr)} · {activeWorkspace.coram}
                  </p>
                </div>
                <Select
                  aria-label="Workspace status"
                  value={activeWorkspace.status}
                  onChange={(e) =>
                    handleStatusChange(activeWorkspace.id, e.target.value as WorkspaceStatus)
                  }
                  containerClassName="w-36"
                  options={[
                    { value: 'Upcoming', label: 'Upcoming' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Finished', label: 'Finished' },
                  ]}
                />
              </div>
            </div>

            {/* Brief & Risk Note */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-subtle bg-surface p-4 space-y-1.5">
                <div className="text-xs font-semibold text-ink-primary">Brief Summary</div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {activeWorkspace.briefSummary}
                </p>
              </div>
              <div className="rounded-xl border border-subtle bg-amber-soft/50 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-status">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Key Risk Note</span>
                </div>
                <p className="text-xs leading-relaxed text-ink-primary">
                  {activeWorkspace.keyRiskNote}
                </p>
              </div>
            </div>

            {/* Interactive Checklist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-ink-primary">
                  Preparation Checklist
                </h4>
                <span className="text-xs text-ink-muted tabular-nums">
                  {activeWorkspace.checklist.filter((c) => c.done).length} of{' '}
                  {activeWorkspace.checklist.length} completed
                </span>
              </div>

              <div className="divide-y divide-subtle overflow-hidden rounded-xl border border-subtle bg-surface">
                {activeWorkspace.checklist.map((item) => {
                  const owner = TEAM_BY_ID[item.ownerId];
                  const catLabel =
                    CATEGORY_LABELS.find((b) => b.key === item.category)?.label ?? item.category;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleChecklistItem(activeWorkspace.id, item.id)}
                      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
                    >
                      <span className="mt-0.5 shrink-0">
                        {item.done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-status" />
                        ) : (
                          <Circle className="h-4 w-4 text-ink-muted" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm leading-snug transition-colors ${
                            item.done
                              ? 'text-ink-muted line-through'
                              : 'font-medium text-ink-primary'
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                          <Badge tone="neutral" size="xs">
                            {catLabel}
                          </Badge>
                          <span className="inline-flex items-center gap-1">
                            <Avatar name={owner.name} initials={owner.initials} size="xs" />
                            <span>{owner.shortName}</span>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Add Checklist Item */}
              <form
                onSubmit={handleAddChecklistItem}
                className="flex flex-col gap-2.5 rounded-xl border border-subtle bg-surface-subtle/40 p-3.5 sm:flex-row sm:items-center"
              >
                <Input
                  value={newItemLabel}
                  onChange={(e) => setNewItemLabel(e.target.value)}
                  placeholder="Add preparation item…"
                  containerClassName="flex-1"
                />
                <Select
                  aria-label="Checklist category"
                  value={newItemCategory}
                  onChange={(e) =>
                    setNewItemCategory(e.target.value as keyof ReadinessBreakdown)
                  }
                  containerClassName="sm:w-36"
                  options={CATEGORY_LABELS.map((b) => ({ value: b.key, label: b.label }))}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  disabled={!newItemLabel.trim()}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add
                </Button>
              </form>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create Hearing Workspace Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Hearing Workspace"
        description="Link a matter to organize counsel assignments, briefs, and a starter checklist."
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-workspace-form"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Create Workspace
            </Button>
          </>
        }
      >
        <form id="create-workspace-form" onSubmit={handleCreateWorkspace} className="space-y-4">
          <Select
            label="Linked Matter"
            value={formMatterId}
            onChange={(e) => {
              const id = e.target.value as MatterId;
              setFormMatterId(id);
              const matter = MATTERS_BY_ID[id];
              if (matter) {
                setFormDate(matter.nextHearingDate);
                setFormPurpose(matter.nextHearingPurpose);
              }
            }}
            options={MATTERS.map((m) => ({
              value: m.id,
              label: `${m.filingNumber} — ${m.shortTitle}`,
            }))}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Hearing Date"
              type="date"
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              required
            />
            <Select
              label="Hearing Purpose"
              value={formPurpose}
              onChange={(e) => setFormPurpose(e.target.value as HearingPurpose)}
              options={PURPOSE_OPTIONS.map((p) => ({ value: p, label: p }))}
            />
          </div>
          <Textarea
            label="Brief Summary"
            value={formSummary}
            onChange={(e) => setFormSummary(e.target.value)}
            placeholder="Outline oral submission hooks, interim reliefs sought, or filings due…"
            rows={3}
          />
          <Textarea
            label="Key Risk Note"
            value={formRiskNote}
            onChange={(e) => setFormRiskNote(e.target.value)}
            placeholder="Flag opposing counsel objections, limitation issues, or pending compliance…"
            rows={2}
          />
        </form>
      </Modal>
    </div>
  );
}
