import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  FileText,
  Gavel,
  Landmark,
  Lightbulb,
  PenLine,
  Radio,
  Scale,
  Sparkles,
  UserCheck,
  Users,
  ArrowUpRight,
  X,
} from 'lucide-react';
import {
  CLIENTS_BY_ID,
  MATTERS_BY_ID,
  TEAM_BY_ID,
  getCasePointsForMatter,
  getDocumentsForMatter,
  getMatterById,
  getTasksForMatter,
} from '@/data';
import type { Matter, MatterId, TimelineEventKind } from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  EmptyState,
  MatterTypeBadge,
  PriorityBadge,
  StatusBadge,
  Tabs,
  type TabItem,
} from '@/components/ui';
import { cn, copyToClipboard, formatCNR, formatRelativeDay, formatShortDate } from '@/lib/utils';

type DrawerTab = 'overview' | 'timeline' | 'documents' | 'case-points' | 'tasks';

export interface MatterDetailDrawerProps {
  matterId: string | null;
  onClose: () => void;
  extraMatters?: Matter[];
}

const TIMELINE_KIND_META: Record<
  TimelineEventKind,
  { label: string; Icon: typeof Calendar; tone: string }
> = {
  filing: { label: 'Filing', Icon: FileText, tone: 'bg-accent-soft text-accent' },
  order: { label: 'Order', Icon: Gavel, tone: 'bg-indigo-soft text-indigo-status' },
  hearing: { label: 'Hearing', Icon: Scale, tone: 'bg-emerald-soft text-emerald-status' },
  notice: { label: 'Notice', Icon: AlertCircle, tone: 'bg-amber-soft text-amber-status' },
  compliance: { label: 'Compliance', Icon: CheckCircle2, tone: 'bg-surface-subtle text-ink-secondary' },
};

const CASE_POINT_TONE = {
  Factual: 'neutral',
  Argument: 'accent',
  Precedent: 'indigo',
  'Relief Sought': 'emerald',
} as const;

export function MatterDetailDrawer({
  matterId,
  onClose,
  extraMatters = [],
}: MatterDetailDrawerProps) {
  const { navigate, openAskAI, addToast } = useAppState();
  const [activeTab, setActiveTab] = useState<DrawerTab>('overview');
  const [copiedCnr, setCopiedCnr] = useState(false);

  useEffect(() => {
    setActiveTab('overview');
    setCopiedCnr(false);
  }, [matterId]);

  const matter = useMemo<Matter | null>(() => {
    if (!matterId) return null;
    const fromExtra = extraMatters.find((m) => m.id === matterId);
    if (fromExtra) return fromExtra;
    if (Object.prototype.hasOwnProperty.call(MATTERS_BY_ID, matterId)) {
      return getMatterById(matterId as MatterId);
    }
    return null;
  }, [matterId, extraMatters]);

  const isSeededMatter = Boolean(
    matter && Object.prototype.hasOwnProperty.call(MATTERS_BY_ID, matter.id)
  );

  const documents = useMemo(
    () => (isSeededMatter && matter ? getDocumentsForMatter(matter.id as MatterId) : []),
    [isSeededMatter, matter]
  );

  const casePoints = useMemo(
    () => (isSeededMatter && matter ? getCasePointsForMatter(matter.id as MatterId) : []),
    [isSeededMatter, matter]
  );

  const tasks = useMemo(
    () => (isSeededMatter && matter ? getTasksForMatter(matter.id as MatterId) : []),
    [isSeededMatter, matter]
  );

  const client = matter ? CLIENTS_BY_ID[matter.clientId] : undefined;
  const leadAdvocate = matter ? TEAM_BY_ID[matter.leadAdvocateId] : undefined;
  const team = matter
    ? matter.teamIds.map((id) => TEAM_BY_ID[id]).filter(Boolean)
    : [];

  const tabItems: TabItem<DrawerTab>[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'timeline', label: 'Timeline', count: matter?.timeline.length ?? 0 },
    { id: 'documents', label: 'Documents', count: documents.length },
    { id: 'case-points', label: 'Case Points', count: casePoints.length },
    { id: 'tasks', label: 'Tasks', count: tasks.length },
  ];

  const handleCopyCnr = async () => {
    if (!matter) return;
    const raw = matter.cnr.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const ok = await copyToClipboard(raw);
    if (ok) {
      setCopiedCnr(true);
      addToast({
        title: 'CNR copied',
        description: raw,
        variant: 'success',
        duration: 2400,
      });
      window.setTimeout(() => setCopiedCnr(false), 1800);
    }
  };

  const handleDraftWithAI = () => {
    onClose();
    navigate('ai-drafting');
  };

  const handleAskAI = () => {
    if (!matter) return;
    openAskAI({
      matterId: matter.id,
      matterTitle: matter.title,
    });
  };

  const handleJump = (route: 'documents' | 'case-points' | 'tasks') => {
    onClose();
    navigate(route);
  };

  return (
    <Drawer
      open={Boolean(matterId && matter)}
      onClose={onClose}
      size="xl"
      hideHeader
      bodyClassName="p-0 flex flex-col overflow-hidden"
    >
      {matter && (
        <>
          {/* Custom rich header */}
          <div className="shrink-0 border-b border-subtle bg-surface px-5 pt-4 pb-0">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <MatterTypeBadge type={matter.practiceArea} />
                  <StatusBadge status={matter.status} size="xs" />
                  <Badge tone="neutral" size="xs">
                    {matter.stage}
                  </Badge>
                  {matter.conflictCheck !== 'Cleared' && (
                    <StatusBadge status={matter.conflictCheck} size="xs" />
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-ink-primary leading-snug">
                  {matter.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                  <span className="font-medium text-ink-primary">{matter.filingNumber}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCnr()}
                    className="inline-flex items-center gap-1.5 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary tabular-nums hover:bg-surface-hover hover:text-ink-primary transition-colors"
                    title="Copy raw 16-character CNR"
                  >
                    <span>{formatCNR(matter.cnr)}</span>
                    {copiedCnr ? (
                      <Check className="h-3 w-3 text-emerald-status" />
                    ) : (
                      <Copy className="h-3 w-3 text-ink-muted" />
                    )}
                  </button>
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <Radio
                      className={cn(
                        'h-3 w-3',
                        matter.liveTracking ? 'text-emerald-status' : 'text-ink-muted'
                      )}
                    />
                    {matter.liveTracking ? 'Live Tracking On' : 'Tracking Off'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close matter details"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Action bar */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 pb-3.5">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<PenLine className="h-3.5 w-3.5" />}
                onClick={handleDraftWithAI}
              >
                Draft with AI
              </Button>
              <Button
                variant="accent-soft"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                onClick={handleAskAI}
              >
                Ask AI about Matter
              </Button>
            </div>

            {/* Underline tabs */}
            <Tabs
              variant="underline"
              size="sm"
              layoutId="matter-drawer-tabs"
              items={tabItems}
              value={activeTab}
              onChange={setActiveTab}
              className="border-b-0"
            />
          </div>

          {/* Scrollable tab body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {activeTab === 'overview' && (
              <>
                {matter.conflictNote && (
                  <div className="rounded-lg bg-rose-soft p-3.5 text-xs text-rose-status flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Conflict Check — {matter.conflictCheck}</p>
                      <p className="mt-0.5 leading-relaxed opacity-90">{matter.conflictNote}</p>
                    </div>
                  </div>
                )}

                {/* Next hearing spotlight */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-surface-subtle p-3.5">
                    <span className="text-[11px] font-medium text-ink-muted">
                      Next Date of Hearing (NDH)
                    </span>
                    <p className="mt-1 text-sm font-semibold text-ink-primary tabular-nums">
                      {formatShortDate(matter.nextHearingDate)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-accent font-medium">
                      {formatRelativeDay(matter.nextHearingDate)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface-subtle p-3.5">
                    <span className="text-[11px] font-medium text-ink-muted">Purpose & Item</span>
                    <p className="mt-1 text-sm font-semibold text-ink-primary">
                      {matter.nextHearingPurpose}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-secondary tabular-nums">
                      {matter.itemNumber ? `Item No. ${matter.itemNumber}` : 'Unlisted / Awaited'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface-subtle p-3.5">
                    <span className="text-[11px] font-medium text-ink-muted">Claim Value</span>
                    <p className="mt-1 text-sm font-semibold text-ink-primary tabular-nums">
                      {matter.claimValueInr ?? 'Non-monetary / Writ'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      Our side: {matter.ourSide}
                    </p>
                  </div>
                </div>

                {/* Court & Parties details */}
                <div className="rounded-xl border border-subtle bg-surface divide-y divide-subtle">
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                        <Landmark className="h-3 w-3" /> Forum / Court
                      </span>
                      <p className="mt-1 text-sm font-medium text-ink-primary">{matter.court}</p>
                      <p className="text-xs text-ink-secondary">{matter.courtHall}</p>
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                        <Gavel className="h-3 w-3" /> Coram / Bench
                      </span>
                      <p className="mt-1 text-sm font-medium text-ink-primary leading-snug">
                        {matter.coram}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] font-medium text-ink-muted">Petitioner</span>
                      <p className="mt-1 text-sm text-ink-primary">{matter.petitioner}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-ink-muted">Respondent</span>
                      <p className="mt-1 text-sm text-ink-primary">{matter.respondent}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] font-medium text-ink-muted">
                        Opposing Counsel
                      </span>
                      <p className="mt-1 text-sm text-ink-primary">{matter.opposingCounsel}</p>
                      {matter.opposingFirm && (
                        <p className="text-xs text-ink-secondary">{matter.opposingFirm}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-ink-muted">Filing Date</span>
                      <p className="mt-1 text-sm text-ink-primary tabular-nums">
                        {formatShortDate(matter.filingDate)}
                      </p>
                      <p className="text-xs text-ink-secondary tabular-nums">
                        Last hearing: {formatShortDate(matter.lastHearingDate)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Last order summary */}
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-ink-primary">Last Order Summary</h3>
                  <p className="rounded-lg bg-surface-subtle p-3.5 text-sm text-ink-secondary leading-relaxed">
                    {matter.lastOrderSummary}
                  </p>
                </div>

                {/* Client & Counsel */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-subtle bg-surface p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                        <UserCheck className="h-3.5 w-3.5 text-ink-muted" /> Client
                      </span>
                      {client && (
                        <Badge tone="neutral" size="xs">
                          {client.segment}
                        </Badge>
                      )}
                    </div>
                    {client ? (
                      <div>
                        <p className="text-sm font-medium text-ink-primary">{client.name}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {client.primaryContact} · {client.city}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">{client.retainerType}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted">Unlinked client record</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-subtle bg-surface p-4 space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
                      <Users className="h-3.5 w-3.5 text-ink-muted" /> Counsel Team
                    </span>
                    <div className="space-y-2">
                      {team.length > 0 ? (
                        team.map((adv) => (
                          <div key={adv.id} className="flex items-center gap-2.5">
                            <Avatar name={adv.name} initials={adv.initials} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-ink-primary">
                                {adv.name}
                                {leadAdvocate?.id === adv.id && (
                                  <span className="ml-1.5 text-[10px] font-medium text-accent">
                                    Lead
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-[11px] text-ink-muted">
                                {adv.role} · {adv.barEnrollmentId}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-ink-muted">No counsel assigned yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tags */}
                {matter.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {matter.tags.map((tag) => (
                      <Badge key={tag} tone="outline" size="xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-1">
                {matter.timeline.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<Calendar className="h-5 w-5" />}
                    title="No timeline events recorded"
                    description="Registry filings, hearings, and orders will appear here chronologically."
                  />
                ) : (
                  <ol className="relative space-y-4">
                    {matter.timeline.map((event, idx) => {
                      const meta = TIMELINE_KIND_META[event.kind];
                      const Icon = meta.Icon;
                      const isLast = idx === matter.timeline.length - 1;
                      return (
                        <li key={event.id} className="relative flex gap-3.5">
                          <div className="flex flex-col items-center">
                            <span
                              className={cn(
                                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                                meta.tone
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            {!isLast && (
                              <span
                                className="mt-1 w-px flex-1 bg-border-subtle"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="flex-1 pb-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-ink-primary">
                                {event.title}
                              </span>
                              <Badge tone="neutral" size="xs">
                                {meta.label}
                              </Badge>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted tabular-nums">
                              <span>{formatShortDate(event.date)}</span>
                              {event.orderNumber && (
                                <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                                  {event.orderNumber}
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
                              {event.summary}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-ink-secondary">
                    Linked filings, certified orders, and pleadings from Document Vault.
                  </p>
                  <Button
                    variant="ghost"
                    size="xs"
                    rightIcon={<ArrowUpRight className="h-3 w-3" />}
                    onClick={() => handleJump('documents')}
                  >
                    Open Vault
                  </Button>
                </div>

                {documents.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<FileText className="h-5 w-5" />}
                    title="No documents linked yet"
                    description="Upload pleadings, Vakalatnama, or certified copies inside the Document Vault."
                  />
                ) : (
                  <div className="divide-y divide-subtle rounded-xl border border-subtle bg-surface overflow-hidden">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-subtle/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-ink-primary truncate">
                              {doc.name}
                            </span>
                            <Badge tone="neutral" size="xs" mono>
                              {doc.format}
                            </Badge>
                            {doc.signed && (
                              <Badge tone="emerald" size="xs">
                                Signed
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {doc.category} · {doc.sizeLabel} · Updated{' '}
                            {formatShortDate(doc.updatedAt)}
                          </p>
                        </div>
                        {doc.version && (
                          <span className="font-mono text-[11px] text-ink-muted shrink-0">
                            {doc.version}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'case-points' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-ink-secondary">
                    Factual chronology, legal arguments, precedents, and relief sought.
                  </p>
                  <Button
                    variant="ghost"
                    size="xs"
                    rightIcon={<ArrowUpRight className="h-3 w-3" />}
                    onClick={() => handleJump('case-points')}
                  >
                    Open Bank
                  </Button>
                </div>

                {casePoints.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<Lightbulb className="h-5 w-5" />}
                    title="No case points captured yet"
                    description="Add statutory references, factual propositions, or precedents in the Case Points bank."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {casePoints.map((cp) => (
                      <div
                        key={cp.id}
                        className="rounded-xl border border-subtle bg-surface p-3.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={CASE_POINT_TONE[cp.type]} size="xs">
                              {cp.type}
                            </Badge>
                            <Badge tone={cp.strength === 'High' ? 'emerald' : 'amber'} size="xs">
                              {cp.strength} Strength
                            </Badge>
                          </div>
                          {cp.verified && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-status">
                              <BookOpen className="h-3 w-3" /> Verified
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-ink-primary">{cp.title}</p>
                        <p className="text-xs text-ink-secondary leading-relaxed">{cp.statement}</p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          {cp.statuteOrCitation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-ink-secondary">
                    Active drafting, filing, and research workstreams linked to this matter.
                  </p>
                  <Button
                    variant="ghost"
                    size="xs"
                    rightIcon={<ArrowUpRight className="h-3 w-3" />}
                    onClick={() => handleJump('tasks')}
                  >
                    Open Tasks
                  </Button>
                </div>

                {tasks.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<CheckSquare className="h-5 w-5" />}
                    title="No tasks assigned"
                    description="Create drafting or filing tasks linked to this matter in the Tasks board."
                  />
                ) : (
                  <div className="divide-y divide-subtle rounded-xl border border-subtle bg-surface overflow-hidden">
                    {tasks.map((task) => {
                      const assignee = TEAM_BY_ID[task.assigneeId];
                      return (
                        <div key={task.id} className="px-4 py-3 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-ink-primary">{task.title}</p>
                              <p className="mt-0.5 text-xs text-ink-secondary line-clamp-2">
                                {task.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <PriorityBadge priority={task.priority} size="xs" />
                              <StatusBadge status={task.status} size="xs" />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                            <div className="flex items-center gap-2">
                              {assignee && (
                                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                                  <Avatar
                                    name={assignee.name}
                                    initials={assignee.initials}
                                    size="xs"
                                  />
                                  {assignee.shortName}
                                </span>
                              )}
                              <span className="tabular-nums">
                                Due {formatShortDate(task.dueDate)}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] tabular-nums">
                              {task.checklistCompleted}/{task.checklistTotal} checks
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </Drawer>
  );
}
