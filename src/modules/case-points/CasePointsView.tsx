import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BadgeCheck,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  FileText,
  Gavel,
  LayoutGrid,
  List,
  Plus,
  Scale,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CASE_POINTS,
  DOCUMENTS,
  MATTERS,
  MATTERS_BY_ID,
  TEAM,
  TEAM_BY_ID,
} from '@/data';
import type {
  AdvocateId,
  CasePoint,
  CasePointStrength,
  CasePointType,
  MatterId,
} from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  EmptyState,
  Input,
  MatterTypeBadge,
  Modal,
  SearchInput,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import {
  cn,
  copyToClipboard,
  formatShortDate,
  listItemVariants,
} from '@/lib';

type TypeFilter = 'all' | CasePointType;
type SortOption = 'newest' | 'strength' | 'title';
type ViewMode = 'grid' | 'list';

const POINT_TYPES: CasePointType[] = ['Factual', 'Argument', 'Precedent', 'Relief Sought'];
const STRENGTH_OPTIONS: CasePointStrength[] = ['High', 'Medium'];

const TYPE_META: Record<
  CasePointType,
  {
    Icon: typeof Scale;
    tone: 'neutral' | 'accent' | 'indigo' | 'emerald';
  }
> = {
  Factual: { Icon: FileText, tone: 'neutral' },
  Argument: { Icon: Scale, tone: 'accent' },
  Precedent: { Icon: BookOpen, tone: 'indigo' },
  'Relief Sought': { Icon: Target, tone: 'emerald' },
};

const STRENGTH_TONE: Record<CasePointStrength, 'emerald' | 'amber'> = {
  High: 'emerald',
  Medium: 'amber',
};

/**
 * Extracts a crisp Indian statute/citation badge label (e.g. "Art. 226", "Sec. 483 BNSS",
 * "Sec. 138 NI Act") while keeping the full citation string visible in the detail drawer.
 */
function formatShortCitation(full: string): string {
  const firstSegment = full.split(';')[0]?.trim() ?? full;
  const shortened = firstSegment
    .replace(/Constitution of India/gi, 'Const.')
    .replace(/Arbitration & Conciliation Act,?\s*1996/gi, 'A&C Act')
    .replace(/Insolvency and Bankruptcy Code,?\s*2016/gi, 'IBC')
    .replace(/Negotiable Instruments Act,?\s*1881/gi, 'NI Act')
    .replace(/Bharatiya Nagarik Suraksha Sanhita\s*\(BNSS\),?\s*2023/gi, 'BNSS')
    .replace(/Consumer Protection Act,?\s*2019/gi, 'CPA 2019')
    .replace(/Code of Civil Procedure,?\s*1908.*/gi, 'CPC')
    .replace(/Article\s+/gi, 'Art. ')
    .replace(/Section\s+/gi, 'Sec. ')
    .replace(/\s*,\s*/g, ' ');
  return shortened.length > 34 ? `${shortened.slice(0, 32).trim()}…` : shortened;
}

interface NewCasePointForm {
  title: string;
  type: CasePointType;
  strength: CasePointStrength;
  matterId: MatterId;
  statuteOrCitation: string;
  statement: string;
  authorId: AdvocateId;
  verified: boolean;
}

const INITIAL_FORM: NewCasePointForm = {
  title: '',
  type: 'Argument',
  strength: 'High',
  matterId: 'MAT-001',
  statuteOrCitation: '',
  statement: '',
  authorId: 'ADV-001',
  verified: false,
};

export function CasePointsView() {
  const { openMatterDrawer, openAskAI, navigate, toast } = useAppState();

  const [points, setPoints] = useState<CasePoint[]>(() => [...CASE_POINTS]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<NewCasePointForm>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const typeCounts = useMemo(() => {
    const counts: Record<TypeFilter, number> = {
      all: points.length,
      Factual: 0,
      Argument: 0,
      Precedent: 0,
      'Relief Sought': 0,
    };
    for (const cp of points) {
      counts[cp.type] += 1;
    }
    return counts;
  }, [points]);

  const filteredPoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = points.filter((cp) => {
      if (typeFilter !== 'all' && cp.type !== typeFilter) return false;
      if (!q) return true;
      const matter = MATTERS_BY_ID[cp.matterId];
      const author = TEAM_BY_ID[cp.authorId];
      return (
        cp.id.toLowerCase().includes(q) ||
        cp.title.toLowerCase().includes(q) ||
        cp.statement.toLowerCase().includes(q) ||
        cp.statuteOrCitation.toLowerCase().includes(q) ||
        cp.type.toLowerCase().includes(q) ||
        cp.matterId.toLowerCase().includes(q) ||
        matter.shortTitle.toLowerCase().includes(q) ||
        author.shortName.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
    } else if (sortBy === 'strength') {
      const weight: Record<CasePointStrength, number> = { High: 0, Medium: 1 };
      sorted.sort((a, b) => weight[a.strength] - weight[b.strength] || b.updatedAt.localeCompare(a.updatedAt));
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }, [points, typeFilter, search, sortBy]);

  const selectedPoint = useMemo(
    () => points.find((cp) => cp.id === selectedId) ?? null,
    [points, selectedId]
  );

  const selectedLinkedDocs = useMemo(() => {
    if (!selectedPoint) return [];
    const docIdSet = new Set(selectedPoint.linkedDocIds);
    return DOCUMENTS.filter((doc) => docIdSet.has(doc.id));
  }, [selectedPoint]);

  const handleCopy = async (label: string, text: string, key: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
      toast({ title: `${label} copied`, description: text, variant: 'success' });
    }
  };

  const handleToggleVerified = (point: CasePoint) => {
    const next = !point.verified;
    setPoints((prev) =>
      prev.map((cp) => (cp.id === point.id ? { ...cp, verified: next, updatedAt: '2026-12-26' } : cp))
    );
    toast({
      title: next ? 'Point marked verified' : 'Verification removed',
      description: `${point.id} updated by partner review.`,
      variant: next ? 'success' : 'info',
    });
  };

  const handleCiteInAskAI = (point: CasePoint) => {
    const matter = MATTERS_BY_ID[point.matterId];
    setSelectedId(null);
    openAskAI({
      matterId: point.matterId,
      matterTitle: matter.shortTitle,
      initialPrompt: `Analyze and strengthen case point ${point.id} ("${point.title}") citing ${point.statuteOrCitation} for ${matter.filingNumber}.`,
    });
  };

  const handleUseInDraft = (point: CasePoint) => {
    const matter = MATTERS_BY_ID[point.matterId];
    toast({
      title: 'Case point sent to AI Drafting',
      description: `${point.id} (${matter.shortTitle}) is ready to insert into your draft.`,
      variant: 'success',
    });
    setSelectedId(null);
    navigate('ai-drafting');
  };

  const handleOpenCreate = () => {
    setForm(INITIAL_FORM);
    setFormError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Headline / title is required.');
      return;
    }
    if (!form.statement.trim()) {
      setFormError('Full legal or factual statement is required.');
      return;
    }
    if (!form.statuteOrCitation.trim()) {
      setFormError('Provide a statutory provision, annexure, or precedent citation.');
      return;
    }

    const nextNum =
      points.reduce((max, cp) => {
        const parsed = Number.parseInt(cp.id.split('-')[2] ?? '0', 10);
        return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
      }, 0) + 1;

    const newPoint: CasePoint = {
      id: `CP-2026-${String(nextNum).padStart(3, '0')}`,
      title: form.title.trim(),
      type: form.type,
      strength: form.strength,
      matterId: form.matterId,
      statement: form.statement.trim(),
      statuteOrCitation: form.statuteOrCitation.trim(),
      linkedDocIds: [],
      authorId: form.authorId,
      updatedAt: '2026-12-26',
      verified: form.verified,
    };

    setPoints((prev) => [newPoint, ...prev]);
    setTypeFilter('all');
    setCreateOpen(false);
    setSelectedId(newPoint.id);
    toast({
      title: 'Case point added',
      description: `${newPoint.id} saved to ${MATTERS_BY_ID[newPoint.matterId].shortTitle}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">
            Case Points
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Critical factual assertions, legal arguments, Indian precedents, and reliefs sought.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenCreate}
        >
          New Case Point
        </Button>
      </div>

      {/* Filter Underline Tabs */}
      <Tabs<TypeFilter>
        layoutId="case-points-filter-tabs"
        variant="underline"
        value={typeFilter}
        onChange={setTypeFilter}
        items={[
          { id: 'all', label: 'All', count: typeCounts.all },
          ...POINT_TYPES.map((type) => {
            const { Icon } = TYPE_META[type];
            return {
              id: type as TypeFilter,
              label: type,
              count: typeCounts[type],
              icon: <Icon className="h-3.5 w-3.5" />,
            };
          }),
        ]}
      />

      {/* Search, Sort & View Controls */}
      <div className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search statement, statute, citation, or code..."
            containerClassName="w-full sm:max-w-sm"
          />
          <Select
            aria-label="Sort case points"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            containerClassName="w-full sm:w-44"
            options={[
              { value: 'newest', label: 'Sort: Newest' },
              { value: 'strength', label: 'Sort: Strength' },
              { value: 'title', label: 'Sort: Title (A–Z)' },
            ]}
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="text-xs text-ink-muted tabular-nums">
            {filteredPoints.length} of {points.length}
          </span>
          <Tabs<ViewMode>
            layoutId="case-points-view-toggle"
            variant="pill"
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            items={[
              { id: 'grid', label: 'Grid', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { id: 'list', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* Content */}
      {filteredPoints.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="No matching case points"
          description="Try clearing your search query or switching to a different category tab."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <motion.div
          layout
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
          <AnimatePresence mode="popLayout">
            {filteredPoints.map((cp) => {
              const matter = MATTERS_BY_ID[cp.matterId];
              const author = TEAM_BY_ID[cp.authorId];
              const typeMeta = TYPE_META[cp.type];
              const TypeIcon = typeMeta.Icon;
              const selected = cp.id === selectedId;

              return (
                <motion.article
                  key={cp.id}
                  layout="position"
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
                  whileHover={{ y: -1 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setSelectedId(cp.id)}
                  className={cn(
                    'flex cursor-pointer flex-col justify-between gap-3.5 rounded-lg border bg-surface p-4 transition-colors duration-150',
                    selected
                      ? 'border-accent bg-accent-soft/30'
                      : 'border-subtle hover:border-strong hover:bg-surface-hover/30'
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleCopy('Case point code', cp.id, `code-${cp.id}`, e)}
                          className="inline-flex items-center gap-1 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary tabular-nums hover:text-ink-primary transition-colors"
                          title="Copy code"
                        >
                          {cp.id}
                          {copiedKey === `code-${cp.id}` ? (
                            <Check className="h-3 w-3 text-emerald-status" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                        <Badge tone={typeMeta.tone} size="xs">
                          <TypeIcon className="h-3 w-3" />
                          {cp.type}
                        </Badge>
                        {cp.verified && (
                          <span title="Verified citation">
                            <BadgeCheck
                              className="h-3.5 w-3.5 text-emerald-status shrink-0"
                              aria-label="Verified"
                            />
                          </span>
                        )}
                      </div>
                      <Badge tone={STRENGTH_TONE[cp.strength]} size="xs" dot>
                        {cp.strength}
                      </Badge>
                    </div>

                    <h2 className="text-sm font-semibold text-ink-primary leading-snug">
                      {cp.title}
                    </h2>

                    <p className="line-clamp-3 text-xs text-ink-secondary leading-relaxed">
                      {cp.statement}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span
                        title={cp.statuteOrCitation}
                        className="inline-flex max-w-full items-center gap-1 rounded-sm border border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-primary truncate"
                      >
                        <Gavel className="h-3 w-3 text-ink-muted shrink-0" />
                        <span className="truncate">{formatShortCitation(cp.statuteOrCitation)}</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMatterDrawer(cp.matterId);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent transition-colors"
                      >
                        <span className="font-mono tabular-nums">{cp.matterId}</span>
                        <span className="max-w-[140px] truncate">{matter.shortTitle}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-subtle pt-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={author.name} initials={author.initials} size="xs" />
                      <span className="truncate text-xs text-ink-secondary">{author.shortName}</span>
                    </div>
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      Updated {formatShortDate(cp.updatedAt)}
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-subtle bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-subtle bg-surface-subtle/60">
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">Code</th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Point &amp; Citation
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">Type</th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">Strength</th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">Matter</th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">Author</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredPoints.map((cp) => {
                  const matter = MATTERS_BY_ID[cp.matterId];
                  const author = TEAM_BY_ID[cp.authorId];
                  const typeMeta = TYPE_META[cp.type];
                  const TypeIcon = typeMeta.Icon;

                  return (
                    <tr
                      key={cp.id}
                      onClick={() => setSelectedId(cp.id)}
                      className={cn(
                        'cursor-pointer transition-colors duration-150',
                        cp.id === selectedId
                          ? 'bg-accent-soft/40'
                          : 'hover:bg-surface-hover/50'
                      )}
                    >
                      <td className="px-4 py-3 align-top">
                        <button
                          type="button"
                          onClick={(e) => handleCopy('Case point code', cp.id, `code-${cp.id}`, e)}
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary tabular-nums hover:bg-surface-subtle hover:text-ink-primary transition-colors whitespace-nowrap"
                        >
                          {cp.id}
                          {copiedKey === `code-${cp.id}` ? (
                            <Check className="h-3 w-3 text-emerald-status" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <div className="flex items-start gap-1.5">
                          <p className="text-sm font-medium text-ink-primary leading-snug">
                            {cp.title}
                          </p>
                          {cp.verified && (
                            <BadgeCheck
                              className="mt-0.5 h-3.5 w-3.5 text-emerald-status shrink-0"
                              aria-label="Verified"
                            />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-1 font-mono text-[11px] text-ink-muted">
                          {formatShortCitation(cp.statuteOrCitation)}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Badge tone={typeMeta.tone} size="xs">
                          <TypeIcon className="h-3 w-3" />
                          {cp.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Badge tone={STRENGTH_TONE[cp.strength]} size="xs" dot>
                          {cp.strength}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openMatterDrawer(cp.matterId);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
                        >
                          <span className="font-mono tabular-nums">{cp.matterId}</span>
                          <span className="max-w-[120px] truncate">{matter.shortTitle}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <Avatar name={author.name} initials={author.initials} size="xs" />
                          <div className="text-xs">
                            <p className="text-ink-primary">{author.shortName}</p>
                            <p className="text-[11px] text-ink-muted tabular-nums">
                              {formatShortDate(cp.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Case Point Detail Drawer */}
      <Drawer
        open={Boolean(selectedPoint)}
        onClose={() => setSelectedId(null)}
        size="lg"
        title={
          selectedPoint ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
                  {selectedPoint.id}
                </span>
                <Badge tone={TYPE_META[selectedPoint.type].tone} size="xs">
                  {selectedPoint.type}
                </Badge>
                <Badge tone={STRENGTH_TONE[selectedPoint.strength]} size="xs" dot>
                  {selectedPoint.strength} Strength
                </Badge>
                {selectedPoint.verified && (
                  <Badge tone="emerald" size="xs">
                    <BadgeCheck className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
              </div>
              <p className="text-base font-semibold text-ink-primary leading-snug whitespace-normal">
                {selectedPoint.title}
              </p>
            </div>
          ) : null
        }
        footer={
          selectedPoint ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="accent-soft"
                  size="sm"
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={() => handleCiteInAskAI(selectedPoint)}
                >
                  Cite in Ask AI
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => handleUseInDraft(selectedPoint)}
                >
                  Use in AI Draft
                </Button>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedPoint && (
          <div className="space-y-6">
            {/* Full Readable Statement (65-75ch measure) */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Substantive Statement
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('Statement', selectedPoint.statement, `stmt-${selectedPoint.id}`)
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                >
                  {copiedKey === `stmt-${selectedPoint.id}` ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy statement
                </button>
              </div>
              <p className="max-w-[68ch] text-sm text-ink-primary leading-relaxed">
                {selectedPoint.statement}
              </p>
            </section>

            {/* Full Statute / Citation */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Statute, Annexure or Precedent Citation
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'Citation',
                      selectedPoint.statuteOrCitation,
                      `cite-${selectedPoint.id}`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                >
                  {copiedKey === `cite-${selectedPoint.id}` ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy citation
                </button>
              </div>
              <div className="rounded-lg border border-subtle bg-surface-subtle/50 p-3.5">
                <p className="font-mono text-xs text-ink-primary leading-relaxed">
                  {selectedPoint.statuteOrCitation}
                </p>
              </div>
            </section>

            {/* Verification & Author */}
            <section className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Avatar
                  name={TEAM_BY_ID[selectedPoint.authorId].name}
                  initials={TEAM_BY_ID[selectedPoint.authorId].initials}
                  size="md"
                />
                <div>
                  <p className="text-sm font-medium text-ink-primary">
                    {TEAM_BY_ID[selectedPoint.authorId].name}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {TEAM_BY_ID[selectedPoint.authorId].role} · Updated{' '}
                    {formatShortDate(selectedPoint.updatedAt)}
                  </p>
                </div>
              </div>
              <Button
                variant={selectedPoint.verified ? 'outline' : 'secondary'}
                size="xs"
                leftIcon={<BadgeCheck className="h-3.5 w-3.5" />}
                onClick={() => handleToggleVerified(selectedPoint)}
              >
                {selectedPoint.verified ? 'Verified' : 'Mark Verified'}
              </Button>
            </section>

            {/* Linked Matter */}
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-ink-secondary">Linked Matter</h3>
              <button
                type="button"
                onClick={() => openMatterDrawer(selectedPoint.matterId)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-subtle bg-surface p-3.5 text-left transition-colors hover:border-accent hover:bg-accent-soft/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                      {selectedPoint.matterId}
                    </span>
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {MATTERS_BY_ID[selectedPoint.matterId].filingNumber}
                    </span>
                    <MatterTypeBadge type={MATTERS_BY_ID[selectedPoint.matterId].practiceArea} />
                  </div>
                  <p className="text-sm font-medium text-ink-primary truncate">
                    {MATTERS_BY_ID[selectedPoint.matterId].title}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {MATTERS_BY_ID[selectedPoint.matterId].court}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-ink-muted shrink-0" />
              </button>
            </section>

            {/* Linked Documents */}
            {selectedLinkedDocs.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Supporting Documents ({selectedLinkedDocs.length})
                </h3>
                <div className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-surface">
                  {selectedLinkedDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-ink-muted shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink-primary">{doc.name}</p>
                          <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {doc.id} · {doc.format} · {doc.sizeLabel}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setSelectedId(null);
                          navigate('documents');
                        }}
                      >
                        Open Vault
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <p className="text-[11px] text-ink-muted leading-relaxed">
              Verify statutory references, pinpoint paragraphs, and precedent currency before relying on any point in oral arguments or pleadings.
            </p>
          </div>
        )}
      </Drawer>

      {/* New Case Point Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="lg"
        title="New Case Point"
        description="Log a factual assertion, legal argument, verified precedent, or relief sought."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="create-case-point-form">
              Save Case Point
            </Button>
          </>
        }
      >
        <form id="create-case-point-form" onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-status/30 bg-rose-soft px-3 py-2 text-xs font-medium text-rose-status">
              {formError}
            </div>
          )}

          <Input
            label="Headline / Proposition *"
            placeholder="e.g. Statutory demand notice served within 30 days of return memo"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Category"
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as CasePointType }))}
              options={POINT_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Strength"
              value={form.strength}
              onChange={(e) =>
                setForm((f) => ({ ...f, strength: e.target.value as CasePointStrength }))
              }
              options={STRENGTH_OPTIONS.map((s) => ({ value: s, label: s }))}
            />
            <Select
              label="Author"
              value={form.authorId}
              onChange={(e) =>
                setForm((f) => ({ ...f, authorId: e.target.value as AdvocateId }))
              }
              options={TEAM.map((m) => ({ value: m.id, label: m.shortName }))}
            />
          </div>

          <Select
            label="Linked Matter"
            value={form.matterId}
            onChange={(e) => setForm((f) => ({ ...f, matterId: e.target.value as MatterId }))}
            options={MATTERS.map((m) => ({
              value: m.id,
              label: `${m.id} · ${m.shortTitle} (${m.filingNumber})`,
            }))}
          />

          <Input
            label="Statute / Precedent / Annexure Citation *"
            placeholder="e.g. Sec. 483 BNSS, 2023; Satender Kumar Antil v. CBI (2022) 10 SCC 51"
            value={form.statuteOrCitation}
            onChange={(e) => setForm((f) => ({ ...f, statuteOrCitation: e.target.value }))}
            className="font-mono text-xs"
            required
          />

          <Textarea
            label="Full Statement *"
            placeholder="State the concise factual or legal proposition with record dates, annexures, or pinpoint ratio..."
            value={form.statement}
            onChange={(e) => setForm((f) => ({ ...f, statement: e.target.value }))}
            className="min-h-[110px]"
            required
          />

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary select-none">
            <input
              type="checkbox"
              checked={form.verified}
              onChange={(e) => setForm((f) => ({ ...f, verified: e.target.checked }))}
              className="h-4 w-4 rounded border-strong accent-[var(--accent)]"
            />
            Mark citation as verified against court record / reporter
          </label>
        </form>
      </Modal>
    </div>
  );
}
