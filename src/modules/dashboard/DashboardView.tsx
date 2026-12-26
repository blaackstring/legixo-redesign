import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Circle,
  FilePlus2,
  Gavel,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  CAUSE_LIST_TODAY,
  getAdvocateById,
  getCourtDistributionChartData,
  getDashboardKPIs,
  getMatterById,
  getMattersByStageChartData,
  getMonthlyFilingsChartData,
  getOpenVsDisposedChartData,
  getTodayCauseList,
  getUrgentTasks,
} from '@/data';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  KpiCard,
  PriorityBadge,
  StatusBadge,
} from '@/components/ui';
import { cn, formatDayMonth, formatRelativeDay, formatShortDate } from '@/lib/utils';
import { EASE_OUT_EXPO, listContainerVariants, listItemVariants } from '@/lib/motion';

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-subtle bg-surface-elevated px-3 py-2 shadow-popover text-xs">
      {label && <p className="font-semibold text-ink-primary mb-1.5">{label}</p>}
      <div className="flex flex-col gap-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? entry.dataKey ?? idx}`} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color ?? 'var(--accent)' }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-semibold text-ink-primary tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const DONUT_COLORS = ['var(--accent)', 'var(--status-indigo)', 'var(--status-emerald)'];

function shortenStageLabel(stage: string): string {
  switch (stage) {
    case 'Pleadings Complete':
      return 'Pleadings';
    case 'Framing of Issues':
      return 'Issues';
    case 'Final Disposal':
      return 'Disposal';
    case 'Order Reserved':
      return 'Reserved';
    case 'Notice Issued':
      return 'Notice';
    default:
      return stage;
  }
}

export function DashboardView() {
  const { navigate, openAskAI, openMatterDrawer, addToast } = useAppState();
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('10:42 AM');
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);

  const kpis = useMemo(() => getDashboardKPIs(), []);
  const stageData = useMemo(
    () =>
      getMattersByStageChartData().map((item) => ({
        ...item,
        shortStage: shortenStageLabel(item.stage),
      })),
    []
  );
  const portfolioData = useMemo(() => getOpenVsDisposedChartData(), []);
  const portfolioTotal = useMemo(
    () => portfolioData.reduce((acc, item) => acc + item.value, 0),
    [portfolioData]
  );
  const courtData = useMemo(() => getCourtDistributionChartData().slice(0, 7), []);
  const filingsTrendData = useMemo(() => getMonthlyFilingsChartData(), []);
  const todayListings = useMemo(() => getTodayCauseList(), []);
  const yellowAlertsCount = useMemo(
    () => todayListings.filter((entry) => entry.status === 'Yellow Alert').length,
    [todayListings]
  );
  const urgentTasks = useMemo(() => getUrgentTasks(6), []);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    window.setTimeout(() => {
      const now = new Date();
      setLastSyncedAt(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
      setRefreshing(false);
      addToast({
        title: 'Chambers overview refreshed',
        description: `Synced with ${CAUSE_LIST_TODAY} synthetic docket snapshot.`,
        variant: 'info',
      });
    }, 320);
  };

  const toggleTaskComplete = (taskId: string, taskTitle: string) => {
    const alreadyDone = completedTaskIds.includes(taskId);
    setCompletedTaskIds((prev) =>
      alreadyDone ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
    addToast({
      title: alreadyDone ? 'Task reopened' : 'Task marked complete',
      description: taskTitle,
      variant: alreadyDone ? 'info' : 'success',
    });
  };

  const remainingUrgentCount = urgentTasks.filter((t) => !completedTaskIds.includes(t.id)).length;

  return (
    <div className="mx-auto w-full max-w-[1480px] space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-1">
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-serif text-[28px] sm:text-[32px] font-medium tracking-[-0.02em] text-ink-primary leading-tight">
            Chambers Overview
          </h1>
          <p className="text-sm text-ink-secondary">
            Daily docket, portfolio health, and upcoming court listings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-2.5 py-1 text-xs text-ink-muted tabular-nums mr-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-status animate-live-pulse" aria-hidden="true" />
            Sat, 26 Dec · {lastSyncedAt}
          </span>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />}
            onClick={handleRefresh}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-ink-secondary" />}
            onClick={() => openAskAI()}
          >
            Ask AI
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}
            onClick={() => navigate('litigations')}
          >
            Import CNR
          </Button>
        </div>
      </header>

      {/* KPI Row */}
      <motion.section
        aria-label="Key chamber metrics"
        variants={listContainerVariants}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <motion.div variants={listItemVariants} className="h-full">
          <KpiCard
            label="Active Matters"
            value={kpis.activeMatters}
            subtitle={`${kpis.urgentMatters} urgent · ${kpis.reservedForOrders} reserved for orders`}
            icon={<Briefcase className="h-4 w-4" />}
            tone="accent"
            onClick={() => navigate('litigations')}
            className="h-full w-full"
          />
        </motion.div>

        <motion.div variants={listItemVariants} className="h-full">
          <KpiCard
            label="Listed Today"
            value={kpis.listedToday}
            subtitle={
              yellowAlertsCount > 0
                ? `${yellowAlertsCount} Yellow Alert${yellowAlertsCount === 1 ? '' : 's'} on live board`
                : 'No proximity alerts right now'
            }
            icon={<Gavel className="h-4 w-4" />}
            tone={yellowAlertsCount > 0 ? 'amber' : 'emerald'}
            onClick={() => navigate('cause-list')}
            className="h-full w-full"
          />
        </motion.div>

        <motion.div variants={listItemVariants} className="h-full">
          <KpiCard
            label="Upcoming Hearings (7d)"
            value={kpis.upcomingHearings7d}
            subtitle="Scheduled across High Courts & SC"
            icon={<CalendarClock className="h-4 w-4" />}
            tone="default"
            onClick={() => navigate('hearings-schedule')}
            className="h-full w-full"
          />
        </motion.div>

        <motion.div variants={listItemVariants} className="h-full">
          <KpiCard
            label="Pending Conflict Checks"
            value={kpis.pendingConflictChecks}
            subtitle={
              kpis.flaggedConflictChecks > 0
                ? `${kpis.flaggedConflictChecks} flagged matter awaiting partner sign-off`
                : 'Zero flagged conflicts'
            }
            icon={<ShieldAlert className="h-4 w-4" />}
            tone={kpis.flaggedConflictChecks > 0 ? 'rose' : 'default'}
            onClick={() => navigate('litigations')}
            className="h-full w-full"
          />
        </motion.div>
      </motion.section>

      {/* Analytics Row */}
      <section aria-label="Portfolio analytics" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cases by Stage */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Cases by Stage</CardTitle>
              <CardDescription>Distribution across litigation lifecycle milestones</CardDescription>
            </div>
            <Badge tone="neutral" size="xs" mono>
              {portfolioTotal} total
            </Badge>
          </CardHeader>
          <CardContent className="h-[248px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="shortStage"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border-subtle)' }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={44}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-surface-hover)', opacity: 0.45 }}
                  content={<ChartTooltip />}
                />
                <Bar
                  dataKey="count"
                  name="Matters"
                  fill="var(--accent)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Portfolio Status Donut */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Portfolio Status</CardTitle>
              <CardDescription>Active docket vs. reserved &amp; disposed matters</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col items-center justify-center gap-4">
            <div className="relative h-[184px] w-full max-w-[220px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={portfolioData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    stroke="var(--bg-surface)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {portfolioData.map((entry, idx) => (
                      <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-semibold tracking-tight text-ink-primary tabular-nums leading-none">
                  {portfolioTotal}
                </span>
                <span className="mt-1 text-[11px] font-medium text-ink-muted">Matters</span>
              </div>
            </div>

            <div className="grid w-full grid-cols-1 gap-2">
              {portfolioData.map((item, idx) => {
                const pct = portfolioTotal > 0 ? Math.round((item.value / portfolioTotal) * 100) : 0;
                return (
                  <div
                    key={item.name}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-md bg-surface-subtle/70 px-3 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-ink-secondary truncate">{item.name}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                      <span className="text-xs font-semibold text-ink-primary">{item.value}</span>
                      <span className="text-[11px] text-ink-muted">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Court Distribution */}
        <Card className="lg:col-span-6 flex flex-col">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Court Distribution</CardTitle>
              <CardDescription>Top forums by active &amp; historical filings</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[248px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={courtData}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-subtle)" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border-subtle)' }}
                />
                <YAxis
                  type="category"
                  dataKey="court"
                  width={142}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-surface-hover)', opacity: 0.45 }}
                  content={<ChartTooltip />}
                />
                <Bar
                  dataKey="count"
                  name="Matters"
                  fill="var(--accent)"
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Filings Trend */}
        <Card className="lg:col-span-6 flex flex-col">
          <CardHeader className="mb-3">
            <div>
              <CardTitle>Monthly Filings Trend</CardTitle>
              <CardDescription>New filings vs. disposals (Jul – Dec 2026)</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-secondary shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                Filed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-status" aria-hidden="true" />
                Disposed
              </span>
            </div>
          </CardHeader>
          <CardContent className="h-[248px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filingsTrendData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                <defs>
                  <linearGradient id="legixoFiledFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="legixoDisposedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--status-emerald)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--status-emerald)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border-subtle)' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="filed"
                  name="Filed"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  fill="url(#legixoFiledFill)"
                  dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 0 }}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="disposed"
                  name="Disposed"
                  stroke="var(--status-emerald)"
                  strokeWidth={2}
                  fill="url(#legixoDisposedFill)"
                  dot={{ r: 3, fill: 'var(--status-emerald)', strokeWidth: 0 }}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      {/* Bottom Operational Grid */}
      <section aria-label="Daily operations" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Today's Cause List Spotlight */}
        <Card padding="none" className="xl:col-span-7 flex flex-col overflow-hidden">
          <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-primary tracking-tight">
                  Today&apos;s Cause List Spotlight
                </h3>
                {yellowAlertsCount > 0 && (
                  <Badge tone="amber" size="xs">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    {yellowAlertsCount} Yellow Alert{yellowAlertsCount === 1 ? '' : 's'}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {formatShortDate(CAUSE_LIST_TODAY)} · Click any listing to inspect full matter dossier
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('cause-list')}
              className="shrink-0"
            >
              Cause List
            </Button>
          </div>

          <div className="divide-y divide-subtle">
            {todayListings.map((entry) => (
              <motion.button
                key={entry.id}
                type="button"
                whileHover={{ x: 2 }}
                transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                onClick={() => openMatterDrawer(entry.matterId)}
                className="flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-surface-subtle/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex flex-col items-center justify-center rounded-md bg-surface-subtle px-2 py-1.5 min-w-[54px] shrink-0">
                    <span className="text-[10px] font-medium text-ink-muted leading-none">ITEM</span>
                    <span className="mt-0.5 code-id text-sm font-semibold text-ink-primary leading-none">
                      {String(entry.itemNo).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink-primary truncate max-w-[360px]">
                        {entry.caseTitle}
                      </span>
                      <span className="code-id text-[11px] text-ink-muted">{entry.filingNumber}</span>
                    </div>
                    <p className="text-xs text-ink-secondary truncate">
                      {entry.court} · {entry.courtHall} · {entry.sessionSlot}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0 pl-[66px] sm:pl-0">
                  <StatusBadge status={entry.status} size="sm" />
                </div>
              </motion.button>
            ))}
          </div>
        </Card>

        {/* Priority Chamber Tasks */}
        <Card padding="none" className="xl:col-span-5 flex flex-col overflow-hidden">
          <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-primary tracking-tight">
                  Priority Chamber Tasks
                </h3>
                <Badge tone="neutral" size="xs" mono>
                  {remainingUrgentCount} open
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Urgent &amp; high-priority filings and court prep deadlines
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('tasks')}
              className="shrink-0"
            >
              All Tasks
            </Button>
          </div>

          <div className="divide-y divide-subtle">
            {urgentTasks.map((task) => {
              const done = completedTaskIds.includes(task.id);
              const assignee = getAdvocateById(task.assigneeId);
              const matter = getMatterById(task.matterId);
              const isOverdue = !done && task.dueDate < CAUSE_LIST_TODAY;

              return (
                <div
                  key={task.id}
                  className={cn(
                    'flex items-start gap-3 px-5 py-3 transition-colors hover:bg-surface-subtle/50',
                    done && 'opacity-65'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(task.id, task.title)}
                    aria-label={done ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`}
                    className="mt-0.5 shrink-0 text-ink-muted hover:text-accent transition-colors rounded-full focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-status" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          'text-sm font-medium leading-snug',
                          done ? 'line-through text-ink-muted' : 'text-ink-primary'
                        )}
                      >
                        {task.title}
                      </p>
                      <PriorityBadge priority={task.priority} size="xs" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => openMatterDrawer(task.matterId)}
                          className="code-id inline-flex items-center rounded bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:text-accent hover:bg-accent-soft transition-colors"
                          title={matter.title}
                        >
                          {task.matterId}
                        </button>
                        <span
                          className={cn(
                            'text-[11px] tabular-nums',
                            isOverdue ? 'font-medium text-rose-status' : 'text-ink-muted'
                          )}
                        >
                          {isOverdue ? 'Overdue · ' : ''}
                          {formatDayMonth(task.dueDate)} ({formatRelativeDay(task.dueDate)})
                        </span>
                      </div>

                      <Avatar name={assignee.name} initials={assignee.initials} size="xs" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </div>
  );
}
