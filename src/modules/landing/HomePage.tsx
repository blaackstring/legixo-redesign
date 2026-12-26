import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileText,
  Gavel,
  Landmark,
  Radio,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AI_CONVERSATIONS, DISPLAY_BOARDS, getTodayCauseList } from '@/data';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LegixoLogo } from '@/components/layout/LegixoLogo';
import { FormattedLegalText } from '@/components/ui/FormattedLegalText';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { RouteId } from '@/context/AppStateContext';

export interface HomePageProps {
  onEnterWorkspace: (route?: RouteId) => void;
}

type WorkflowStepId = 'sync' | 'track' | 'prepare' | 'draft';

const WORKFLOW_STEPS: Array<{
  id: WorkflowStepId;
  title: string;
  summary: string;
  detail: string;
  route: RouteId;
  metric: string;
  metricLabel: string;
  Icon: typeof Radio;
}> = [
  {
    id: 'sync',
    title: 'eCourts & Tribunal Sync',
    summary: 'Import any 16-character CNR to mirror Daily & Supplementary Cause Lists automatically.',
    detail: 'Matches active matters across the Supreme Court, 25 High Courts, District Courts, NCLT, DRT, and Consumer Commissions with automated order capture.',
    route: 'cause-list',
    metric: '11',
    metricLabel: 'Forums linked',
    Icon: Landmark,
  },
  {
    id: 'track',
    title: 'Live Display Board Alerts',
    summary: 'Track courtroom serial numbers and trigger Yellow Alerts before your item is called.',
    detail: 'Stop jumping across browser tabs during morning mentioning. See live bench movement, pass-overs, and proximity countdowns in one calm console.',
    route: 'display-board',
    metric: '2 items',
    metricLabel: 'Alert threshold',
    Icon: Radio,
  },
  {
    id: 'prepare',
    title: 'Matter Dossier & Hearings',
    summary: 'Unite Case Points, documents, counsel rosters, and readiness scoring in full-page dossiers.',
    detail: 'Every hearing links directly to its chronological timeline, affidavit vault, opposing counsel record, and pre-hearing checklist.',
    route: 'hearings-workspace',
    metric: '5',
    metricLabel: 'Listed today',
    Icon: Gavel,
  },
  {
    id: 'draft',
    title: 'Context-Aware Legal AI',
    summary: 'Ask legal questions or draft pleadings grounded directly in your active case file.',
    detail: 'Generate Vakalatnamas, Sec. 138 NI notices, Bail Applications u/s 483 BNSS, and Synopses with inline statutory & precedent citations.',
    route: 'ask-ai',
    metric: '6',
    metricLabel: 'Draft templates',
    Icon: Sparkles,
  },
];

const COURT_ECOSYSTEM_NODES = [
  { id: 'sc', label: 'Supreme Court', sub: 'Court No. 4 · Item 12', status: 'Yellow Alert', style: { left: '4%', top: '10%' }, x1: 20, y1: 22 },
  { id: 'dhc', label: 'Delhi High Court', sub: 'Court Hall 4 · Item 18', status: 'In Session', statusTone: 'emerald' as const, style: { right: '4%', top: '10%' }, x1: 80, y1: 22 },
  { id: 'bhc', label: 'Bombay High Court', sub: 'Court No. 19 (OS)', status: 'Live Sync', style: { right: '4%', bottom: '10%' }, x1: 80, y1: 78 },
  { id: 'nclt', label: 'NCLT Mumbai', sub: 'Hall IV · CP(IB) 642', status: 'Yellow Alert', style: { left: '4%', bottom: '10%' }, x1: 20, y1: 78 },
];

const COURT_FORUMS = [
  'Supreme Court of India',
  'Delhi High Court',
  'Bombay High Court',
  'Rajasthan High Court',
  'Allahabad High Court',
  'Jharkhand High Court',
  'High Court of Orissa',
  'NCLT & NCLAT',
  'DRT-I Delhi',
  'NCDRC New Delhi',
];

export function HomePage({ onEnterWorkspace }: HomePageProps) {
  const reduced = useReducedMotion();
  const [activeStep, setActiveStep] = useState<WorkflowStepId>('sync');
  const [selectedBoardIdx, setSelectedBoardIdx] = useState(0);
  const [liveTickOffset, setLiveTickOffset] = useState(0);
  const [aiSampleIdx, setAiSampleIdx] = useState(0);

  // Subtle live ticker simulating courtroom board progression every 4.5s
  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => {
      setLiveTickOffset((n) => (n + 1) % 3);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const currentStep = WORKFLOW_STEPS.find((s) => s.id === activeStep) ?? WORKFLOW_STEPS[0];
  const board = DISPLAY_BOARDS[selectedBoardIdx] ?? DISPLAY_BOARDS[0];
  const activeRoom = board.courtrooms.find((r) => r.myMatterId) ?? board.courtrooms[0];
  const activeAiSample = AI_CONVERSATIONS[aiSampleIdx] ?? AI_CONVERSATIONS[0];
  const todayListings = getTodayCauseList();
  const liveSerial = activeRoom ? activeRoom.currentItem + liveTickOffset : 12;

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Marketing Navigation */}
      <header className="sticky top-0 z-topbar border-b border-subtle bg-sidebar/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <LegixoLogo />
            <nav aria-label="Homepage sections" className="hidden md:flex items-center gap-5 text-sm text-ink-secondary shrink-0">
              <a href="#ecosystem" className="whitespace-nowrap hover:text-ink-primary transition-colors">
                Ecosystem
              </a>
              <a href="#workflow" className="whitespace-nowrap hover:text-ink-primary transition-colors">
                How It Works
              </a>
              <a href="#intelligence" className="whitespace-nowrap hover:text-ink-primary transition-colors">
                Live Preview
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex">
              <ThemeSwitcher compact layoutId="home-theme-switcher" />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEnterWorkspace('ask-ai')}
              className="hidden sm:inline-flex"
            >
              Ask AI
            </Button>
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => onEnterWorkspace('dashboard')}
            >
              Open Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 sm:px-8">
        {/* Hero — Classic Editorial Legal Tech */}
        <section className="grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface px-3 py-1 text-xs text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-status animate-live-pulse" aria-hidden="true" />
              <span>Indian Litigation OS · eCourts &amp; AI Native</span>
            </div>

            <h1 className="font-serif text-[40px] sm:text-[52px] font-medium tracking-[-0.025em] leading-[1.08] text-ink-primary">
              Quiet precision for modern chambers.
            </h1>

            <p className="max-w-[54ch] text-base leading-relaxed text-ink-secondary">
              Unify daily cause lists, live courtroom display boards, full-page matter dossiers, and citation-backed AI drafting in one authoritative workspace — crafted for bright court corridors and late-night briefings alike.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => onEnterWorkspace('dashboard')}
              >
                Open Workspace
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => onEnterWorkspace('display-board')}
              >
                View Live Display Board
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-status" />
                Supreme Court &amp; 25 High Courts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-status" />
                BNS / BNSS / IBC ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-status" />
                Light · Dark · System parity
              </span>
            </div>
          </motion.div>

          {/* Dynamic Living Court-Ecosystem Hub */}
          <motion.div
            id="ecosystem"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-subtle bg-surface p-6 sm:p-8 shadow-subtle">
              <div className="flex items-center justify-between gap-2 pb-5 border-b border-subtle">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <span className="h-2 w-2 rounded-full bg-emerald-status animate-live-pulse" />
                  Live Courtroom Network (Demo Simulation)
                </div>
                <span className="code-id text-[11px] text-ink-muted tabular-nums">
                  10:42 IST
                </span>
              </div>

              {/* Connected orbital visual */}
              <div className="relative my-4 h-[310px] w-full rounded-xl bg-canvas/70 border border-subtle overflow-hidden">
                {/* Architectural dashed SVG connector lines + flowing sync pulses */}
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {COURT_ECOSYSTEM_NODES.map((node, idx) => (
                    <g key={node.id}>
                      <line
                        x1={node.x1}
                        y1={node.y1}
                        x2="50"
                        y2="50"
                        stroke="var(--border-strong)"
                        strokeWidth="0.35"
                        strokeDasharray="1.6 1.6"
                      />
                      {!reduced && (
                        <motion.circle
                          r="0.9"
                          fill={node.statusTone === 'emerald' ? 'var(--status-emerald)' : 'var(--status-amber)'}
                          initial={{ cx: node.x1, cy: node.y1, opacity: 0 }}
                          animate={{
                            cx: [node.x1, 50],
                            cy: [node.y1, 50],
                            opacity: [0, 0.9, 0],
                          }}
                          transition={{
                            duration: 2.8,
                            delay: idx * 0.65,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      )}
                    </g>
                  ))}
                </svg>

                {/* Center Hub — Legixo Core */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                  <motion.button
                    type="button"
                    whileHover={reduced ? undefined : { scale: 1.04 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => onEnterWorkspace('dashboard')}
                    className="flex flex-col items-center gap-1.5 rounded-2xl border border-strong bg-surface-elevated px-5 py-3.5 shadow-popover"
                  >
                    <Scale className="h-5 w-5 text-ink-primary" />
                    <span className="text-xs font-semibold tracking-tight text-ink-primary whitespace-nowrap">
                      Legixo Core
                    </span>
                    <span className="code-id text-[10px] text-emerald-status whitespace-nowrap">
                      18 matters synced
                    </span>
                  </motion.button>
                </div>

                {/* Live Court Nodes */}
                {COURT_ECOSYSTEM_NODES.map((node, idx) => (
                  <motion.button
                    key={node.id}
                    type="button"
                    onClick={() => onEnterWorkspace('display-board')}
                    initial={reduced ? false : { opacity: 0, scale: 0.94 }}
                    animate={
                      reduced
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 1, scale: 1, y: [0, idx % 2 === 0 ? -3 : 3, 0] }
                    }
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            opacity: { duration: 0.4, delay: idx * 0.08 },
                            y: { duration: 5.2 + idx * 0.7, repeat: Infinity, ease: 'easeInOut' },
                          }
                    }
                    style={node.style}
                    className="absolute z-10 flex flex-col items-start rounded-xl border border-subtle bg-surface px-3 py-2 text-left shadow-subtle hover:border-strong transition-colors w-[156px] sm:w-[172px]"
                  >
                    <span className="text-[11px] font-semibold text-ink-primary truncate w-full">
                      {node.label}
                    </span>
                    <span className="text-[10px] text-ink-muted truncate w-full mt-0.5">
                      {node.sub}
                    </span>
                    <span
                      className={cn(
                        'mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium',
                        node.statusTone === 'emerald' ? 'text-emerald-status' : 'text-amber-status'
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          node.statusTone === 'emerald' ? 'bg-emerald-status' : 'bg-amber-status'
                        )}
                      />
                      {node.status}
                    </span>
                  </motion.button>
                ))}
              </div>

              {/* Dynamic live footer feed */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                <div className="flex items-center gap-2 text-ink-secondary">
                  <Badge tone="amber" size="xs">
                    Live Board
                  </Badge>
                  <span>
                    {board.shortName} · {activeRoom?.courtHall ?? 'Court Hall 4'} now calling{' '}
                    <strong className="code-id text-ink-primary">Item #{liveSerial}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('cause-list')}
                  className="inline-flex items-center gap-1 font-medium text-ink-primary hover:underline"
                >
                  Open Cause List
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Forum Coverage Strip */}
        <section aria-label="Supported Indian courts and tribunals" className="border-t border-subtle py-6">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-ink-muted">
            {COURT_FORUMS.map((forum) => (
              <span key={forum} className="whitespace-nowrap tracking-wide">
                {forum}
              </span>
            ))}
          </div>
        </section>

        {/* How It Works — Interactive Stepper */}
        <section id="workflow" className="border-t border-subtle py-16 lg:py-20">
          <div className="max-w-2xl space-y-2.5 mb-10">
            <h2 className="font-serif text-3xl sm:text-[36px] font-medium tracking-[-0.02em] text-ink-primary">
              How Legixo runs your morning docket
            </h2>
            <p className="text-sm sm:text-base text-ink-secondary">
              Select a stage to inspect the live workflow connected inside your chamber workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              {WORKFLOW_STEPS.map((step) => {
                const Icon = step.Icon;
                const active = step.id === activeStep;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStep(step.id)}
                    className={cn(
                      'relative rounded-xl border px-5 py-4 text-left transition-colors',
                      active
                        ? 'border-strong bg-surface shadow-subtle'
                        : 'border-subtle bg-transparent hover:bg-surface/60'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-workflow-highlight"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-xl border border-strong pointer-events-none"
                        aria-hidden="true"
                      />
                    )}
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                          active
                            ? 'border-strong bg-surface-subtle text-ink-primary'
                            : 'border-subtle bg-transparent text-ink-muted'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink-primary">{step.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                          {step.summary}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.id}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="flex h-full flex-col justify-between gap-6 rounded-2xl border border-subtle bg-surface p-7 sm:p-8 shadow-subtle"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <Badge tone="neutral" size="sm">
                        Active Module Preview
                      </Badge>
                      <div className="text-right tabular-nums">
                        <div className="font-serif text-2xl font-medium text-ink-primary leading-none">
                          {currentStep.metric}
                        </div>
                        <div className="mt-1 text-[11px] text-ink-muted">
                          {currentStep.metricLabel}
                        </div>
                      </div>
                    </div>

                    <h3 className="font-serif text-2xl font-medium text-ink-primary">
                      {currentStep.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-secondary max-w-[60ch]">
                      {currentStep.detail}
                    </p>

                    {/* Contextual live snippet per step */}
                    <div className="mt-4 divide-y divide-subtle overflow-hidden rounded-xl border border-subtle bg-canvas/50">
                      {todayListings.slice(0, 3).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-ink-primary truncate">
                              {entry.caseTitle}
                            </div>
                            <div className="mt-0.5 text-ink-muted truncate">
                              <span className="code-id">Item {String(entry.itemNo).padStart(2, '0')}</span> · {entry.court}
                            </div>
                          </div>
                          <Badge
                            tone={entry.status === 'Yellow Alert' ? 'amber' : 'emerald'}
                            size="xs"
                          >
                            {entry.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-5">
                    <span className="text-xs text-ink-muted">
                      Interactive synthetic demo data connected across all 14 modules
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      onClick={() => onEnterWorkspace(currentStep.route)}
                    >
                      Open {currentStep.title.split(' ')[0]}
                    </Button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Interactive Live Preview: Display Board + Ask AI */}
        <section id="intelligence" className="border-t border-subtle py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Live Display Board Switcher */}
            <div className="lg:col-span-5 flex flex-col gap-5 rounded-2xl border border-subtle bg-surface p-6 sm:p-7 shadow-subtle">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-ink-primary">
                  Display Board Pulse
                </h3>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-status">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-status animate-live-pulse" />
                  Live Demo
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DISPLAY_BOARDS.slice(0, 4).map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBoardIdx(idx)}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-xs transition-colors',
                      selectedBoardIdx === idx
                        ? 'border-strong bg-surface-subtle text-ink-primary font-medium'
                        : 'border-subtle text-ink-muted hover:text-ink-primary'
                    )}
                  >
                    {b.shortName}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-subtle rounded-xl border border-subtle bg-canvas/50">
                {board.courtrooms.slice(0, 3).map((room) => (
                  <div key={room.id} className="flex items-center justify-between gap-3 px-4 py-3.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary">{room.courtHall}</div>
                      <div className="mt-0.5 text-ink-muted truncate">{room.bench}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="code-id text-sm font-semibold text-ink-primary tabular-nums">
                        #{room.currentItem + (room.id === activeRoom?.id ? liveTickOffset : 0)}
                      </div>
                      <div className="text-[10px] text-ink-muted">{room.status}</div>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="mt-auto self-start"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => onEnterWorkspace('display-board')}
              >
                Open Full Board
              </Button>
            </div>

            {/* Interactive Ask AI Preview */}
            <div className="lg:col-span-7 flex flex-col gap-5 rounded-2xl border border-subtle bg-surface p-6 sm:p-7 shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-ink-primary">
                  Matter-Grounded Ask AI
                </h3>
                <Badge tone="neutral" size="xs">
                  Interactive Sample
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {AI_CONVERSATIONS.slice(0, 3).map((sample, idx) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setAiSampleIdx(idx)}
                    className={cn(
                      'rounded-md border px-3 py-1.5 text-xs transition-colors',
                      aiSampleIdx === idx
                        ? 'border-strong bg-surface-subtle text-ink-primary font-medium'
                        : 'border-subtle text-ink-muted hover:text-ink-primary'
                    )}
                  >
                    {sample.title.split('—')[0].trim()}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeAiSample.id}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="space-y-4 rounded-xl border border-subtle bg-canvas/50 p-5"
                >
                  <div className="text-xs font-medium text-ink-muted">Prompt</div>
                  <div className="text-sm font-medium text-ink-primary">
                    {activeAiSample.prompt}
                  </div>
                  <div className="border-t border-subtle pt-4">
                    <FormattedLegalText
                      text={activeAiSample.response}
                      className="space-y-2.5 text-xs leading-relaxed text-ink-secondary line-clamp-6"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeAiSample.citations.slice(0, 2).map((cit) => (
                      <span
                        key={cit.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-surface px-2.5 py-1 text-[11px] text-ink-secondary"
                      >
                        <BookOpen className="h-3 w-3 text-ink-muted shrink-0" />
                        {cit.label}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-auto flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() => onEnterWorkspace('ask-ai')}
                >
                  Open Ask AI Workspace
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => onEnterWorkspace('ai-drafting')}
                >
                  Try AI Drafting
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Classic Footer CTA */}
        <section className="border-t border-subtle py-16 text-center">
          <div className="mx-auto max-w-xl space-y-5">
            <h2 className="font-serif text-3xl font-medium tracking-[-0.02em] text-ink-primary">
              Ready for your morning cause list.
            </h2>
            <p className="text-sm text-ink-secondary">
              Explore the complete chambers dashboard, calendar, Kanban board, client directory, document vault, and hearing workspace with realistic Indian legal sample data.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => onEnterWorkspace('dashboard')}
              >
                Launch /dashboard
              </Button>
              <Button
                variant="outline"
                size="lg"
                leftIcon={<CalendarClock className="h-4 w-4" />}
                onClick={() => onEnterWorkspace('calendar')}
              >
                View Hearing Calendar
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-subtle bg-sidebar/60">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-ink-muted sm:px-8">
          <div className="flex items-center gap-3">
            <LegixoLogo />
            <span>· Legal Operating System</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Synthetic demo environment · No live eCourts records displayed</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
