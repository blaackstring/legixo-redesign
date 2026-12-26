import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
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
  Card,
  EmptyState,
  MatterTypeBadge,
  PriorityBadge,
  StatusBadge,
  Tabs,
  type TabItem,
} from '@/components/ui';
import { cn, copyToClipboard, formatCNR, formatRelativeDay, formatShortDate } from '@/lib/utils';

type DetailTab = 'overview' | 'timeline' | 'documents' | 'case-points' | 'tasks';

export interface MatterDetailPageProps {
  matterId: string;
  onBack: () => void;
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

export function MatterDetailPage({ matterId, onBack, extraMatters = [] }: MatterDetailPageProps) {
  const { navigate, openAskAI, addToast } = useAppState();
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [copiedCnr, setCopiedCnr] = useState(false);

  useEffect(() => {
    setActiveTab('overview');
    setCopiedCnr(false);
  }, [matterId]);

  const matter = useMemo<Matter | null>(() => {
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

  if (!matter) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>
          Back
        </Button>
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="Matter not found"
          description="The requested litigation record could not be loaded."
          action={
            <Button variant="secondary" size="sm" onClick={onBack}>
              Return to previous page
            </Button>
          }
        />
      </div>
    );
  }

  const client = CLIENTS_BY_ID[matter.clientId];
  const leadAdvocate = TEAM_BY_ID[matter.leadAdvocateId];
  const team = matter.teamIds.map((id) => TEAM_BY_ID[id]).filter(Boolean);

  const tabItems: TabItem<DetailTab>[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'timeline', label: 'Timeline', count: matter.timeline.length },
    { id: 'documents', label: 'Documents', count: documents.length },
    { id: 'case-points', label: 'Case Points', count: casePoints.length },
    { id: 'tasks', label: 'Tasks', count: tasks.length },
  ];

  const handleCopyCnr = async () => {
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

  return (
    <div className="space-y-7">
      {/* Top breadcrumb / back bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-ink-secondary" />}
            onClick={() => openAskAI({ matterId: matter.id, matterTitle: matter.title })}
          >
            Ask AI about Matter
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PenLine className="h-3.5 w-3.5" />}
            onClick={() => {
              onBack();
              navigate('ai-drafting');
            }}
          >
            Draft with AI
          </Button>
        </div>
      </div>

      {/* Header card */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <MatterTypeBadge type={matter.practiceArea} />
          <StatusBadge status={matter.status} />
          <Badge tone="neutral" size="sm">
            {matter.stage}
          </Badge>
          {matter.liveTracking && (
            <Badge tone="emerald" size="sm">
              <Radio className="h-3 w-3" aria-hidden="true" />
              eCourts Sync
            </Badge>
          )}
        </div>

        <h1 className="font-serif text-2xl sm:text-[30px] font-medium tracking-[-0.018em] text-ink-primary leading-tight max-w-4xl">
          {matter.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
          <span className="code-id font-medium text-ink-primary">{matter.filingNumber}</span>
          <span className="text-ink-muted" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleCopyCnr}
            className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-surface px-2.5 py-1 text-xs code-id text-ink-secondary hover:border-strong hover:text-ink-primary transition-colors"
            title="Copy raw 16-character CNR"
          >
            <span>{formatCNR(matter.cnr)}</span>
            {copiedCnr ? (
              <Check className="h-3 w-3 text-emerald-status" />
            ) : (
              <Copy className="h-3 w-3 text-ink-muted" />
            )}
          </button>
          <span className="text-ink-muted" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5 text-ink-muted" />
            {matter.court} ({matter.courtHall})
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-subtle">
        <Tabs
          items={tabItems}
          value={activeTab}
          onChange={setActiveTab}
          variant="underline"
          layoutId="matter-page-tabs"
        />
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <Card>
              <h2 className="text-sm font-semibold text-ink-primary">Matter Summary &amp; Last Order</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary max-w-[72ch]">
                {matter.lastOrderSummary}
              </p>
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-subtle pt-5 sm:grid-cols-3 text-xs">
                <div>
                  <div className="text-ink-muted">Next Date of Hearing</div>
                  <div className="mt-1 text-sm font-semibold text-ink-primary tabular-nums">
                    {formatShortDate(matter.nextHearingDate)}
                  </div>
                  <div className="mt-0.5 text-ink-muted">{formatRelativeDay(matter.nextHearingDate)}</div>
                </div>
                <div>
                  <div className="text-ink-muted">Purpose</div>
                  <div className="mt-1 text-sm font-medium text-ink-primary">
                    {matter.nextHearingPurpose}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">Conflict Check</div>
                  <div className="mt-1">
                    <StatusBadge status={matter.conflictCheck} size="sm" />
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="text-sm font-semibold text-ink-primary">Parties &amp; Representation</h2>
              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-ink-muted">Petitioner / Appellant</div>
                  <div className="font-medium text-ink-primary">{matter.petitioner}</div>
                  {leadAdvocate && (
                    <div className="text-xs text-ink-secondary">Lead Counsel: {leadAdvocate.name}</div>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-ink-muted">Respondent / Opposite Party</div>
                  <div className="font-medium text-ink-primary">{matter.respondent}</div>
                  <div className="text-xs text-ink-secondary">Opposing Counsel: {matter.opposingCounsel}</div>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <Card>
              <h2 className="text-sm font-semibold text-ink-primary">Coram &amp; Courtroom</h2>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Forum</dt>
                  <dd className="text-right font-medium text-ink-primary">{matter.court}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Coram / Bench</dt>
                  <dd className="text-right font-medium text-ink-primary">{matter.coram}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Court Hall</dt>
                  <dd className="text-right font-medium text-ink-primary">{matter.courtHall}</dd>
                </div>
                {matter.itemNumber && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-ink-muted">Item No.</dt>
                    <dd className="text-right code-id font-medium text-ink-primary">
                      #{matter.itemNumber}
                    </dd>
                  </div>
                )}
              </dl>
            </Card>

            <Card>
              <h2 className="text-sm font-semibold text-ink-primary">Client &amp; Chamber Team</h2>
              {client && (
                <div className="mt-4 flex items-center gap-3 pb-4 border-b border-subtle">
                  <UserCheck className="h-4 w-4 text-ink-muted shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink-primary truncate">{client.name}</div>
                    <div className="text-xs text-ink-muted">{client.segment} · {client.city}</div>
                  </div>
                </div>
              )}
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Users className="h-3.5 w-3.5" />
                  <span>Assigned Advocates ({team.length})</span>
                </div>
                <div className="space-y-2.5">
                  {team.map((member) => (
                    <div key={member.id} className="flex items-center gap-2.5">
                      <Avatar name={member.name} initials={member.initials} size="xs" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-ink-primary truncate">{member.name}</div>
                        <div className="text-[11px] text-ink-muted">{member.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'timeline' && (
        <Card>
          <div className="space-y-5">
            {matter.timeline.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="No timeline events recorded"
                description="Filings, orders, and hearing updates will appear here as they sync."
              />
            ) : (
              <div className="divide-y divide-subtle">
                {matter.timeline.map((evt) => {
                  const meta = TIMELINE_KIND_META[evt.kind];
                  const Icon = meta.Icon;
                  return (
                    <div key={evt.id} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                      <span
                        className={cn(
                          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                          meta.tone
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-ink-primary">{evt.title}</span>
                          <span className="text-xs text-ink-muted tabular-nums">
                            {formatShortDate(evt.date)}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-ink-secondary max-w-[70ch]">
                          {evt.summary}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      )}

      {activeTab === 'documents' && (
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink-primary">Linked Matter Documents</h2>
            <Button
              variant="ghost"
              size="xs"
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              onClick={() => {
                onBack();
                navigate('documents');
              }}
            >
              Open Vault
            </Button>
          </div>
          {documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No documents linked yet"
              description="Upload pleadings, Vakalatnamas, or certified copies in the Documents Vault."
            />
          ) : (
            <div className="divide-y divide-subtle">
              {documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-ink-muted shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink-primary truncate">{doc.name}</div>
                      <div className="text-xs text-ink-muted">
                        <span className="code-id">{doc.id}</span> · {doc.category} · Updated {formatShortDate(doc.updatedAt)}
                      </div>
                    </div>
                  </div>
                  <Badge tone="neutral" size="xs" mono>
                    {doc.sizeLabel}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'case-points' && (
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink-primary">Case Points &amp; Authorities</h2>
            <Button
              variant="ghost"
              size="xs"
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              onClick={() => {
                onBack();
                navigate('case-points');
              }}
            >
              Manage Case Points
            </Button>
          </div>
          {casePoints.length === 0 ? (
            <EmptyState
              icon={<Lightbulb className="h-5 w-5" />}
              title="No case points added"
              description="Capture factual assertions, arguments, and statutory precedents for this matter."
            />
          ) : (
            <div className="divide-y divide-subtle">
              {casePoints.map((cp) => (
                <div key={cp.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="code-id text-xs text-ink-muted">{cp.id}</span>
                    <Badge tone={CASE_POINT_TONE[cp.type]} size="xs">
                      {cp.type}
                    </Badge>
                    <Badge tone="neutral" size="xs">
                      {cp.strength}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-ink-primary">{cp.title}</h3>
                  <p className="text-xs leading-relaxed text-ink-secondary max-w-[72ch]">
                    {cp.statement}
                  </p>
                  {cp.statuteOrCitation && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{cp.statuteOrCitation}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'tasks' && (
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink-primary">Matter Tasks</h2>
            <Button
              variant="ghost"
              size="xs"
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              onClick={() => {
                onBack();
                navigate('tasks');
              }}
            >
              Open Task Board
            </Button>
          </div>
          {tasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No tasks assigned"
              description="Add drafting, filing, or research tasks from the Kanban board."
            />
          ) : (
            <div className="divide-y divide-subtle">
              {tasks.map((task) => (
                <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink-primary">{task.title}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">
                      <span className="code-id">{task.id}</span> · Due {formatShortDate(task.dueDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={task.priority} size="xs" />
                    <StatusBadge status={task.status} size="xs" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
