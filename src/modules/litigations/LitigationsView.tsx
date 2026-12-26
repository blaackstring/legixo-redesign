import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Archive,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Pin,
  Plus,
  Radio,
  Scale,
  Sparkles,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { CAUSE_LIST_TODAY, CLIENTS, CLIENTS_BY_ID, MATTERS } from '@/data';
import type {
  CourtEstablishmentName,
  CourtLevel,
  Matter,
  MatterId,
  MatterStatus,
  PracticeArea,
} from '@/types/legal';
import { useAppState } from '@/context';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  KpiCard,
  MatterTypeBadge,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
} from '@/components/ui';
import { cn, copyToClipboard, formatCNR, formatRelativeDay, formatShortDate } from '@/lib/utils';
import { SPRING_DRAWER } from '@/lib/motion';
import { MatterDetailDrawer } from './MatterDetailDrawer';

type KpiFilter = 'all' | 'active' | 'upcoming' | 'live' | 'client' | 'disposed';

export interface LitigationsViewProps {
  extraMatters?: Matter[];
  onImportMatter?: (matter: Matter) => void;
}

const PRACTICE_AREA_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All Practice Areas' },
  { value: 'Writ', label: 'Writ' },
  { value: 'Civil', label: 'Civil' },
  { value: 'Criminal', label: 'Criminal' },
  { value: 'Commercial', label: 'Commercial' },
  { value: 'Insolvency', label: 'Insolvency' },
  { value: 'Arbitration', label: 'Arbitration' },
  { value: 'Consumer', label: 'Consumer' },
];

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Urgent', label: 'Urgent' },
  { value: 'Reserved for Orders', label: 'Reserved for Orders' },
  { value: 'Disposed', label: 'Disposed' },
  { value: 'Archived', label: 'Archived' },
];

const COURT_LEVEL_MAP: Record<CourtEstablishmentName, CourtLevel> = {
  'Supreme Court of India': 'Supreme Court',
  'High Court of Delhi': 'High Court',
  'High Court of Judicature at Bombay': 'High Court',
  'Rajasthan High Court (Jaipur Bench)': 'High Court',
  'Allahabad High Court (Lucknow Bench)': 'High Court',
  'Jharkhand High Court (Ranchi)': 'High Court',
  'High Court of Orissa': 'High Court',
  'NCLT Mumbai': 'Tribunal',
  'DRT-I Delhi': 'Tribunal',
  'NCDRC New Delhi': 'Tribunal',
  'Saket District Court': 'District Court',
};

const SAMPLE_CNRS = [
  {
    cnr: 'DLHC010214802026',
    filingNumber: 'W.P.(C) 6142/2026',
    title: 'Navbharat Renewables Pvt. Ltd. v. Solar Energy Corp. of India',
    shortTitle: 'Navbharat Renewables v. SECI',
    petitioner: 'Navbharat Renewables Pvt. Ltd.',
    respondent: 'Solar Energy Corporation of India Ltd.',
    court: 'High Court of Delhi' as CourtEstablishmentName,
    courtHall: 'Court No. 14',
    coram: "Hon'ble Mr. Justice Prateek Jalan",
    practiceArea: 'Writ' as PracticeArea,
    claimValueInr: '₹19.4 Cr',
  },
  {
    cnr: 'MHHC010319042026',
    filingNumber: 'ARB.P. 308/2026',
    title: 'Konkan Marine Logistics LLP v. Western Dockyard Authority',
    shortTitle: 'Konkan Marine v. Western Dockyard',
    petitioner: 'Konkan Marine Logistics LLP',
    respondent: 'Western Dockyard Authority',
    court: 'High Court of Judicature at Bombay' as CourtEstablishmentName,
    courtHall: 'Court No. 19 (OS)',
    coram: "Hon'ble Mr. Justice R. I. Chagla",
    practiceArea: 'Arbitration' as PracticeArea,
    claimValueInr: '₹12.8 Cr',
  },
];

export function LitigationsView({ extraMatters: propExtraMatters = [], onImportMatter }: LitigationsViewProps) {
  const { selectedMatterId, openMatterDrawer, closeMatterDrawer, openAskAI, addToast } =
    useAppState();

  const [localImported, setLocalImported] = useState<Matter[]>([]);
  const [overrides, setOverrides] = useState<
    Record<string, { pinned?: boolean; liveTracking?: boolean }>
  >({});
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [search, setSearch] = useState('');
  const [practiceArea, setPracticeArea] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Import CNR modal state
  const [importOpen, setImportOpen] = useState(false);
  const [sampleCursor, setSampleCursor] = useState(0);
  const [cnrInput, setCnrInput] = useState('');
  const [courtInput, setCourtInput] = useState<CourtEstablishmentName>('High Court of Delhi');
  const [titleInput, setTitleInput] = useState('');
  const [filingInput, setFilingInput] = useState('');
  const [areaInput, setAreaInput] = useState<PracticeArea>('Writ');
  const [clientInput, setClientInput] = useState(CLIENTS[0]?.id ?? 'CLI-001');
  const [cnrError, setCnrError] = useState('');

  const allExtraMatters = useMemo(() => {
    const merged = new Map<string, Matter>();
    for (const m of propExtraMatters) merged.set(m.id, m);
    for (const m of localImported) merged.set(m.id, m);
    return Array.from(merged.values());
  }, [propExtraMatters, localImported]);

  const matters = useMemo(() => {
    const combined = [...allExtraMatters, ...MATTERS];
    const seen = new Set<string>();
    const result: Matter[] = [];
    for (const m of combined) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      const patch = overrides[m.id];
      result.push(patch ? { ...m, ...patch } : m);
    }
    return result;
  }, [allExtraMatters, overrides]);

  const kpis = useMemo(() => {
    const active = matters.filter(
      (m) => m.status !== 'Disposed' && m.status !== 'Archived'
    ).length;
    const upcoming = matters.filter(
      (m) =>
        m.status !== 'Disposed' &&
        m.status !== 'Archived' &&
        m.nextHearingDate >= CAUSE_LIST_TODAY &&
        m.nextHearingDate <= '2027-01-09'
    ).length;
    const live = matters.filter((m) => m.liveTracking).length;
    const clientLinked = matters.filter((m) => Boolean(m.clientId)).length;
    const disposed = matters.filter(
      (m) => m.status === 'Disposed' || m.status === 'Archived'
    ).length;
    return { active, upcoming, live, clientLinked, disposed };
  }, [matters]);

  const filteredMatters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matters
      .filter((m) => {
        if (kpiFilter === 'active' && (m.status === 'Disposed' || m.status === 'Archived')) {
          return false;
        }
        if (
          kpiFilter === 'upcoming' &&
          (m.status === 'Disposed' ||
            m.status === 'Archived' ||
            m.nextHearingDate < CAUSE_LIST_TODAY ||
            m.nextHearingDate > '2027-01-09')
        ) {
          return false;
        }
        if (kpiFilter === 'live' && !m.liveTracking) return false;
        if (kpiFilter === 'client' && !m.clientId) return false;
        if (kpiFilter === 'disposed' && m.status !== 'Disposed' && m.status !== 'Archived') {
          return false;
        }
        if (practiceArea !== 'all' && m.practiceArea !== practiceArea) return false;
        if (statusFilter !== 'all' && m.status !== (statusFilter as MatterStatus)) return false;
        if (!q) return true;
        const clientName = CLIENTS_BY_ID[m.clientId]?.name ?? '';
        return (
          m.title.toLowerCase().includes(q) ||
          m.filingNumber.toLowerCase().includes(q) ||
          m.cnr.toLowerCase().includes(q) ||
          formatCNR(m.cnr).toLowerCase().includes(q) ||
          m.court.toLowerCase().includes(q) ||
          m.coram.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          a.nextHearingDate.localeCompare(b.nextHearingDate)
      );
  }, [matters, kpiFilter, practiceArea, statusFilter, search]);

  const viewingImportedMatter = useMemo(
    () =>
      selectedMatterId
        ? localImported.find((m) => m.id === selectedMatterId) ?? null
        : null,
    [selectedMatterId, localImported]
  );

  const togglePin = (id: string) => {
    const target = matters.find((m) => m.id === id);
    if (!target) return;
    const nextPinned = !target.pinned;
    setOverrides((prev) => ({
      ...prev,
      [id]: { ...prev[id], pinned: nextPinned },
    }));
    addToast({
      title: nextPinned ? 'Matter pinned to top' : 'Matter unpinned',
      description: target.shortTitle,
      variant: 'info',
      duration: 2000,
    });
  };

  const toggleLiveTracking = (id: string) => {
    const target = matters.find((m) => m.id === id);
    if (!target) return;
    const nextLive = !target.liveTracking;
    setOverrides((prev) => ({
      ...prev,
      [id]: { ...prev[id], liveTracking: nextLive },
    }));
    addToast({
      title: nextLive ? 'Live tracking enabled' : 'Live tracking paused',
      description: `${target.filingNumber} · eCourts Sync`,
      variant: nextLive ? 'success' : 'info',
      duration: 2200,
    });
  };

  const handleCopyCNR = async (id: string, cnr: string) => {
    const raw = cnr.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const ok = await copyToClipboard(raw);
    if (ok) {
      setCopiedId(id);
      addToast({
        title: 'CNR copied',
        description: raw,
        variant: 'success',
        duration: 2200,
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    }
  };

  const handleFillSample = () => {
    const sample = SAMPLE_CNRS[sampleCursor % SAMPLE_CNRS.length];
    setCnrInput(sample.cnr);
    setCourtInput(sample.court);
    setTitleInput(sample.title);
    setFilingInput(sample.filingNumber);
    setAreaInput(sample.practiceArea);
    setCnrError('');
    setSampleCursor((c) => c + 1);
  };

  const handleResetImportForm = () => {
    setCnrInput('');
    setTitleInput('');
    setFilingInput('');
    setCnrError('');
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCnr = cnrInput.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (cleanCnr.length !== 16) {
      setCnrError('Enter a valid 16-character eCourts CNR (or use Auto-fill Sample).');
      return;
    }

    const sampleMatch = SAMPLE_CNRS.find((s) => s.cnr === cleanCnr);
    const nextNum = matters.length + 1;
    const newId = `MAT-${String(nextNum).padStart(3, '0')}` as MatterId;
    const finalTitle =
      titleInput.trim() ||
      sampleMatch?.title ||
      `Imported Matter (${formatCNR(cleanCnr)})`;
    const finalFiling =
      filingInput.trim() || sampleMatch?.filingNumber || `W.P.(C) ${7200 + nextNum}/2026`;
    const [pet = finalTitle, resp = 'Union of India & Ors.'] = finalTitle.split(/\s+v\.\s+/i);

    const newMatter: Matter = {
      id: newId,
      title: finalTitle,
      shortTitle: sampleMatch?.shortTitle ?? finalTitle.slice(0, 32),
      cnr: cleanCnr,
      filingNumber: finalFiling,
      court: courtInput,
      courtLevel: COURT_LEVEL_MAP[courtInput],
      courtHall: sampleMatch?.courtHall ?? 'Court No. 9',
      coram: sampleMatch?.coram ?? "Hon'ble Single Judge Bench",
      petitioner: sampleMatch?.petitioner ?? pet,
      respondent: sampleMatch?.respondent ?? resp,
      ourSide: 'Petitioner',
      practiceArea: areaInput,
      status: 'Active',
      stage: 'Admission',
      filingDate: CAUSE_LIST_TODAY,
      nextHearingDate: '2026-12-30',
      lastHearingDate: CAUSE_LIST_TODAY,
      nextHearingPurpose: 'Admission',
      lastOrderSummary:
        'Imported via CNR Lookup (Sample Demo Data). Verify Coram, next listing date, and annexures before filing.',
      liveTracking: true,
      pinned: true,
      conflictCheck: 'Pending',
      opposingCounsel: 'Standing Counsel (To be updated)',
      claimValueInr: sampleMatch?.claimValueInr,
      clientId: clientInput as Matter['clientId'],
      leadAdvocateId: 'ADV-001',
      teamIds: ['ADV-001', 'ADV-003'],
      tags: ['Imported CNR', areaInput],
      timeline: [
        {
          id: `TL-${newId}-1`,
          date: CAUSE_LIST_TODAY,
          kind: 'filing',
          title: 'Imported via CNR Lookup',
          summary: `Docket added to workspace from ${formatCNR(cleanCnr)} (Sample Demo Data).`,
        },
      ],
    };

    if (onImportMatter) {
      onImportMatter(newMatter);
    } else {
      setLocalImported((prev) => [newMatter, ...prev]);
    }
    setImportOpen(false);
    handleResetImportForm();
    addToast({
      title: 'Case imported via CNR',
      description: `${newMatter.filingNumber} added and pinned with Live Tracking enabled.`,
      variant: 'success',
    });
  };

  const toggleKpi = (target: KpiFilter) => {
    setKpiFilter((prev) => (prev === target ? 'all' : target));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">Litigations</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track active matters, upcoming hearings, eCourts sync status, and client portfolios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" size="md">
            Sample Demo Data
          </Badge>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setImportOpen(true)}
          >
            Import Case (CNR)
          </Button>
        </div>
      </div>

      {/* 5 clickable filter KPI cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          label="Active Litigations"
          value={kpis.active}
          subtitle="Open & urgent matters"
          icon={<Scale className="h-4 w-4" />}
          tone="accent"
          active={kpiFilter === 'active'}
          onClick={() => toggleKpi('active')}
        />
        <KpiCard
          label="Upcoming Hearings"
          value={kpis.upcoming}
          subtitle="Next 14 days"
          icon={<CalendarClock className="h-4 w-4" />}
          tone="amber"
          active={kpiFilter === 'upcoming'}
          onClick={() => toggleKpi('upcoming')}
        />
        <KpiCard
          label="Live Tracking"
          value={kpis.live}
          subtitle="eCourts Sync active"
          icon={<Radio className="h-4 w-4" />}
          tone="emerald"
          active={kpiFilter === 'live'}
          onClick={() => toggleKpi('live')}
        />
        <KpiCard
          label="Client-Linked"
          value={kpis.clientLinked}
          subtitle="Assigned to retainers"
          icon={<UserCheck className="h-4 w-4" />}
          tone="indigo"
          active={kpiFilter === 'client'}
          onClick={() => toggleKpi('client')}
        />
        <KpiCard
          label="Disposed / Archived"
          value={kpis.disposed}
          subtitle="Closed portfolio"
          icon={<Archive className="h-4 w-4" />}
          tone="default"
          active={kpiFilter === 'disposed'}
          onClick={() => toggleKpi('disposed')}
          className="col-span-2 md:col-span-1"
        />
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search case title, filing no., CNR, court, client…"
            containerClassName="w-full sm:w-80"
            aria-label="Search litigations"
          />
          <Select
            value={practiceArea}
            onChange={(e) => setPracticeArea(e.target.value)}
            options={PRACTICE_AREA_OPTIONS}
            aria-label="Filter by practice area"
            containerClassName="min-w-[180px] flex-1 sm:flex-none sm:w-48"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
            containerClassName="min-w-[156px] flex-1 sm:flex-none sm:w-44"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(kpiFilter !== 'all' || practiceArea !== 'all' || statusFilter !== 'all' || search) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setKpiFilter('all');
                setPracticeArea('all');
                setStatusFilter('all');
                setSearch('');
              }}
            >
              Reset filters
            </Button>
          )}
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {filteredMatters.length} of {matters.length} matters
          </span>
        </div>
      </div>

      {/* Table */}
      {filteredMatters.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="No matters match your filters"
          description="Try clearing the search query or selecting a different KPI card or practice area."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setKpiFilter('all');
                setPracticeArea('all');
                setStatusFilter('all');
                setSearch('');
              }}
            >
              Show All Matters
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-subtle bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-subtle bg-surface-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="w-10 px-3 py-3 text-center">Pin</th>
                  <th className="px-4 py-3">Matter &amp; CNR</th>
                  <th className="px-4 py-3">Court &amp; Coram</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Stage &amp; NDH</th>
                  <th className="px-4 py-3 text-center">Live Tracking</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredMatters.map((matter) => {
                  const client = CLIENTS_BY_ID[matter.clientId];
                  const isCopied = copiedId === matter.id;
                  return (
                    <motion.tr
                      key={matter.id}
                      layout="position"
                      transition={SPRING_DRAWER}
                      className={cn(
                        'group transition-colors duration-150 hover:bg-surface-subtle/45',
                        matter.pinned && 'bg-accent-soft/[0.22]'
                      )}
                    >
                      {/* Pin */}
                      <td className="px-3 py-3.5 text-center align-top">
                        <button
                          type="button"
                          onClick={() => togglePin(matter.id)}
                          aria-label={matter.pinned ? 'Unpin matter' : 'Pin matter'}
                          title={matter.pinned ? 'Unpin matter' : 'Pin matter to top'}
                          className={cn(
                            'inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                            matter.pinned
                              ? 'bg-accent-soft text-accent'
                              : 'text-ink-muted hover:bg-surface-subtle hover:text-ink-primary'
                          )}
                        >
                          <Pin
                            className={cn(
                              'h-3.5 w-3.5 transition-transform duration-150',
                              matter.pinned && 'rotate-45 fill-current'
                            )}
                          />
                        </button>
                      </td>

                      {/* Case title + filing no + copyable CNR */}
                      <td className="px-4 py-3.5 align-top max-w-[300px]">
                        <button
                          type="button"
                          onClick={() => openMatterDrawer(matter.id)}
                          className="text-left text-sm font-semibold text-ink-primary hover:text-accent transition-colors leading-snug"
                        >
                          {matter.title}
                        </button>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <MatterTypeBadge type={matter.practiceArea} />
                          <span className="text-xs font-medium text-ink-secondary">
                            {matter.filingNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyCNR(matter.id, matter.cnr)}
                          className="mt-1 inline-flex items-center gap-1 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary hover:bg-surface-hover hover:text-ink-primary transition-colors"
                          title="Copy raw 16-character CNR"
                        >
                          <span>{formatCNR(matter.cnr)}</span>
                          {isCopied ? (
                            <Check className="h-3 w-3 text-emerald-status" />
                          ) : (
                            <Copy className="h-3 w-3 text-ink-muted" />
                          )}
                        </button>
                      </td>

                      {/* Court & Coram */}
                      <td className="px-4 py-3.5 align-top max-w-[230px]">
                        <p className="text-xs font-medium text-ink-primary">{matter.court}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">{matter.courtHall}</p>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-muted">
                          {matter.coram}
                        </p>
                      </td>

                      {/* Client */}
                      <td className="px-4 py-3.5 align-top max-w-[180px]">
                        <p className="text-xs font-medium text-ink-primary">
                          {client?.name ?? '—'}
                        </p>
                        {client && (
                          <p className="mt-0.5 text-[11px] text-ink-muted">{client.segment}</p>
                        )}
                      </td>

                      {/* Stage + NDH */}
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={matter.stage} size="xs" />
                            <StatusBadge status={matter.status} size="xs" />
                          </div>
                          <div className="text-xs text-ink-primary font-medium tabular-nums">
                            {formatShortDate(matter.nextHearingDate)}
                          </div>
                          <span className="text-[11px] text-ink-muted">
                            {formatRelativeDay(matter.nextHearingDate)}
                          </span>
                        </div>
                      </td>

                      {/* Live Tracking toggle switch */}
                      <td className="px-4 py-3.5 text-center align-top">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={matter.liveTracking}
                          aria-label={`Toggle live tracking for ${matter.shortTitle}`}
                          onClick={() => toggleLiveTracking(matter.id)}
                          className={cn(
                            'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-150',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-surface',
                            matter.liveTracking ? 'bg-emerald-status' : 'bg-border-strong'
                          )}
                        >
                          <span
                            className={cn(
                              'pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150',
                              matter.liveTracking ? 'translate-x-4' : 'translate-x-0.5'
                            )}
                          />
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="xs"
                            leftIcon={<Sparkles className="h-3 w-3" />}
                            onClick={() =>
                              openAskAI({
                                matterId: matter.id,
                                matterTitle: matter.title,
                              })
                            }
                          >
                            Ask AI
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            leftIcon={<ExternalLink className="h-3 w-3" />}
                            onClick={() => openMatterDrawer(matter.id)}
                          >
                            Open
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import Case (CNR) Modal */}
      <Modal
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
          setCnrError('');
        }}
        title="Import Case via eCourts CNR"
        description="Enter a 16-character CNR to fetch docket metadata into your workspace (Sample Demo Data)."
        size="md"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setImportOpen(false);
                setCnrError('');
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="import-cnr-form">
              Import Matter
            </Button>
          </>
        }
      >
        <form id="import-cnr-form" onSubmit={handleImportSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-subtle px-3.5 py-2.5">
            <span className="text-xs text-ink-secondary">
              Try a valid synthetic CNR to preview instant docket import.
            </span>
            <Button
              variant="outline"
              size="xs"
              leftIcon={<Wand2 className="h-3 w-3" />}
              onClick={handleFillSample}
            >
              Auto-fill Sample
            </Button>
          </div>

          <Input
            label="16-Character CNR"
            placeholder="e.g. DLHC010214802026"
            value={cnrInput}
            onChange={(e) => {
              setCnrInput(e.target.value.toUpperCase());
              if (cnrError) setCnrError('');
            }}
            error={cnrError}
            hint="Alphanumeric only — no spaces or hyphens needed."
            className="font-mono tracking-wide uppercase"
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Registration / Filing No."
              placeholder="W.P.(C) 6142/2026"
              value={filingInput}
              onChange={(e) => setFilingInput(e.target.value)}
            />
            <Select
              label="Practice Area"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value as PracticeArea)}
              options={PRACTICE_AREA_OPTIONS.filter((o) => o.value !== 'all')}
            />
          </div>

          <Input
            label="Case Title"
            placeholder="Petitioner v. Respondent"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Court / Tribunal"
              value={courtInput}
              onChange={(e) => setCourtInput(e.target.value as CourtEstablishmentName)}
              options={(Object.keys(COURT_LEVEL_MAP) as CourtEstablishmentName[]).map((c) => ({
                value: c,
                label: c,
              }))}
            />
            <Select
              label="Link Client"
              value={clientInput}
              onChange={(e) => setClientInput(e.target.value as Matter['clientId'])}
              options={CLIENTS.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
        </form>
      </Modal>

      {/* Keep fallback drawer mounted when standalone so AnimatePresence exit slide runs */}
      {!onImportMatter && (
        <MatterDetailDrawer
          matterId={viewingImportedMatter?.id ?? null}
          onClose={closeMatterDrawer}
          extraMatters={allExtraMatters}
        />
      )}
    </div>
  );
}
