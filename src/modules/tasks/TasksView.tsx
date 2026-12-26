import React, { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Columns3,
  List,
  Plus,
} from 'lucide-react';
import {
  CAUSE_LIST_TODAY,
  MATTERS,
  TASKS,
  TEAM,
  getAdvocateById,
  getMatterById,
} from '@/data';
import type {
  AdvocateId,
  LegalTask,
  MatterId,
  TaskPriority,
  TaskStatus,
  TaskTag,
} from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  KpiCard,
  Modal,
  PriorityBadge,
  SearchInput,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui';
import { cn, formatDayMonth, formatRelativeDay } from '@/lib/utils';
import { EASE_IN_OUT_SMOOTH, SPRING_DRAWER, pageTransitionVariants } from '@/lib/motion';

type ViewMode = 'kanban' | 'list';
type KpiFilter = 'all' | 'todo' | 'active' | 'done';

const COLUMNS: Array<{
  id: TaskStatus;
  label: string;
  dotClass: string;
  wipLimit?: number;
}> = [
  { id: 'todo', label: 'To Do', dotClass: 'bg-ink-muted' },
  { id: 'in_progress', label: 'In Progress', dotClass: 'bg-accent', wipLimit: 6 },
  { id: 'in_review', label: 'In Review', dotClass: 'bg-indigo-status', wipLimit: 5 },
  { id: 'done', label: 'Done', dotClass: 'bg-emerald-status' },
];

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'in_review', 'done'];

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

const ALL_TAGS: TaskTag[] = ['Drafting', 'Research', 'Filing', 'Evidence', 'Client', 'Court'];

export function TasksView() {
  const { openMatterDrawer, addToast } = useAppState();
  const [tasks, setTasks] = useState<LegalTask[]>(() => [...TASKS]);
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [createOpen, setCreateOpen] = useState(false);

  // New task form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('high');
  const [newStatus, setNewStatus] = useState<TaskStatus>('todo');
  const [newMatterId, setNewMatterId] = useState<MatterId>('MAT-001');
  const [newAssigneeId, setNewAssigneeId] = useState<AdvocateId>('ADV-003');
  const [newDueDate, setNewDueDate] = useState('2026-12-30');
  const [newTag, setNewTag] = useState<TaskTag>('Drafting');
  const [formError, setFormError] = useState('');

  const counts = useMemo(() => {
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const active = tasks.filter((t) => t.status === 'in_progress' || t.status === 'in_review').length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const overdue = tasks.filter((t) => t.status !== 'done' && t.dueDate < CAUSE_LIST_TODAY).length;
    return { total: tasks.length, todo, active, done, overdue };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (kpiFilter === 'todo' && task.status !== 'todo') return false;
      if (kpiFilter === 'active' && task.status !== 'in_progress' && task.status !== 'in_review') {
        return false;
      }
      if (kpiFilter === 'done' && task.status !== 'done') return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all' && task.assigneeId !== assigneeFilter) return false;
      if (q) {
        const matter = getMatterById(task.matterId);
        const hay = `${task.id} ${task.title} ${task.description} ${task.matterId} ${matter.filingNumber} ${task.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, search, priorityFilter, assigneeFilter, kpiFilter]);

  const moveTaskStatus = (taskId: string, nextStatus: TaskStatus) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === nextStatus) return;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: nextStatus,
              checklistCompleted: nextStatus === 'done' ? task.checklistTotal : task.checklistCompleted,
            }
          : task
      )
    );
    addToast({
      title: `Moved to ${STATUS_LABELS[nextStatus]}`,
      description: target.title,
      variant: nextStatus === 'done' ? 'success' : 'info',
    });
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setFormError('Enter a task title before saving.');
      return;
    }

    const nextSeq = String(tasks.length + 1).padStart(3, '0');
    const created: LegalTask = {
      id: `TSK-2026-${nextSeq}`,
      title: trimmed,
      description: newDescription.trim() || `Chamber action item linked to ${newMatterId}.`,
      status: newStatus,
      priority: newPriority,
      matterId: newMatterId,
      assigneeId: newAssigneeId,
      dueDate: newDueDate,
      estimatedHours: 2,
      tags: [newTag],
      checklistCompleted: 0,
      checklistTotal: 3,
      createdAt: CAUSE_LIST_TODAY,
    };

    setTasks((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewTitle('');
    setNewDescription('');
    setFormError('');
    setKpiFilter('all');
    addToast({
      title: 'Task created',
      description: `${created.id} · ${created.title}`,
      variant: 'success',
    });
  };

  const resetFilters = () => {
    setSearch('');
    setPriorityFilter('all');
    setAssigneeFilter('all');
    setKpiFilter('all');
  };

  const hasFilters =
    search.trim().length > 0 || priorityFilter !== 'all' || assigneeFilter !== 'all' || kpiFilter !== 'all';

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary leading-tight">
            Tasks
          </h1>
          <p className="text-sm text-ink-secondary">
            Litigation workflow, drafting deadlines &amp; chamber assignments
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setCreateOpen(true)}
        >
          New Task
        </Button>
      </header>

      {/* 4 Clickable KPI Summary Cards */}
      <section aria-label="Task summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Total Tasks"
          value={counts.total}
          subtitle={`${counts.overdue} overdue across active docket`}
          icon={<CheckSquare className="h-4 w-4" />}
          tone="default"
          active={kpiFilter === 'all'}
          onClick={() => setKpiFilter('all')}
        />
        <KpiCard
          label="To Do"
          value={counts.todo}
          subtitle="Queued drafting & filings"
          icon={<CircleDot className="h-4 w-4" />}
          tone="amber"
          active={kpiFilter === 'todo'}
          onClick={() => setKpiFilter((prev) => (prev === 'todo' ? 'all' : 'todo'))}
        />
        <KpiCard
          label="In Progress / Review"
          value={counts.active}
          subtitle="Active partner & associate review"
          icon={<Clock className="h-4 w-4" />}
          tone="accent"
          active={kpiFilter === 'active'}
          onClick={() => setKpiFilter((prev) => (prev === 'active' ? 'all' : 'active'))}
        />
        <KpiCard
          label="Completed"
          value={counts.done}
          subtitle="Signed off & filed"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="emerald"
          active={kpiFilter === 'done'}
          onClick={() => setKpiFilter((prev) => (prev === 'done' ? 'all' : 'done'))}
        />
      </section>

      {/* Filter Toolbar */}
      <Card padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search tasks, MAT IDs, filing numbers…"
            containerClassName="w-full sm:w-64 lg:w-72"
          />

          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            containerClassName="w-[140px]"
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />

          <Select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            containerClassName="w-[170px]"
            options={[
              { value: 'all', label: 'All Assignees' },
              ...TEAM.map((adv) => ({ value: adv.id, label: adv.shortName })),
            ]}
          />

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-accent hover:underline px-1.5"
            >
              Clear filters
            </button>
          )}
        </div>

        <Tabs<ViewMode>
          variant="pill"
          size="sm"
          layoutId="tasks-view-mode"
          value={viewMode}
          onChange={setViewMode}
          items={[
            { id: 'kanban', label: 'Kanban', icon: <Columns3 className="h-3.5 w-3.5" /> },
            { id: 'list', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
          ]}
        />
      </Card>

      {/* Main Content */}
      <AnimatePresence mode="wait" initial={false}>
        {viewMode === 'kanban' ? (
          <motion.div
            key="kanban-view"
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <LayoutGroup id="tasks-kanban">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {COLUMNS.map((col) => {
                  const colTasks = filteredTasks.filter((t) => t.status === col.id);
                  const overWip = col.wipLimit !== undefined && colTasks.length > col.wipLimit;

                  return (
                    <section
                      key={col.id}
                      aria-label={col.label}
                      className="flex min-h-[320px] flex-col gap-3 rounded-lg bg-surface-subtle/60 p-3 border border-subtle"
                    >
                      {/* Column Header */}
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cn('h-2 w-2 rounded-full shrink-0', col.dotClass)} aria-hidden="true" />
                          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-primary truncate">
                            {col.label}
                          </h2>
                          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-surface px-1.5 text-[11px] font-semibold text-ink-secondary tabular-nums">
                            {colTasks.length}
                          </span>
                        </div>

                        {col.wipLimit !== undefined && (
                          <span
                            className={cn(
                              'text-[10px] font-medium tabular-nums',
                              overWip ? 'text-amber-status' : 'text-ink-muted'
                            )}
                          >
                            WIP {colTasks.length}/{col.wipLimit}
                          </span>
                        )}
                      </div>

                      {/* Cards */}
                      <div className="flex flex-1 flex-col gap-2.5">
                        <AnimatePresence initial={false}>
                          {colTasks.map((task) => {
                            const assignee = getAdvocateById(task.assigneeId);
                            const matter = getMatterById(task.matterId);
                            const idx = STATUS_ORDER.indexOf(task.status);
                            const prevStatus = idx > 0 ? STATUS_ORDER[idx - 1] : null;
                            const nextStatus = idx < STATUS_ORDER.length - 1 ? STATUS_ORDER[idx + 1] : null;
                            const isOverdue = task.status !== 'done' && task.dueDate < CAUSE_LIST_TODAY;

                            return (
                              <motion.article
                                key={task.id}
                                layout="position"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{
                                  opacity: 0,
                                  scale: 0.98,
                                  transition: { duration: 0.12, ease: EASE_IN_OUT_SMOOTH },
                                }}
                                transition={{ layout: SPRING_DRAWER, duration: 0.18 }}
                                className="flex flex-col gap-2.5 rounded-lg border border-subtle bg-surface p-3.5 transition-colors hover:border-strong"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openMatterDrawer(task.matterId)}
                                    className="code-id inline-flex items-center rounded bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:bg-accent-soft hover:text-accent transition-colors"
                                    title={`${matter.filingNumber} — ${matter.title}`}
                                  >
                                    {task.matterId}
                                  </button>
                                  <PriorityBadge priority={task.priority} size="xs" />
                                </div>

                                <div className="space-y-1">
                                  <h3
                                    className={cn(
                                      'text-sm font-medium leading-snug',
                                      task.status === 'done'
                                        ? 'line-through text-ink-muted'
                                        : 'text-ink-primary'
                                    )}
                                  >
                                    {task.title}
                                  </h3>
                                  <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                                    {task.description}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {task.tags.slice(0, 2).map((tag) => (
                                    <Badge key={tag} tone="neutral" size="xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                  <span className="ml-auto text-[11px] text-ink-muted tabular-nums">
                                    {task.checklistCompleted}/{task.checklistTotal} done
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-subtle pt-2.5">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Avatar name={assignee.name} initials={assignee.initials} size="xs" />
                                    <span
                                      className={cn(
                                        'text-[11px] tabular-nums truncate',
                                        isOverdue ? 'font-medium text-rose-status' : 'text-ink-muted'
                                      )}
                                      title={formatRelativeDay(task.dueDate)}
                                    >
                                      {isOverdue ? 'Overdue · ' : ''}
                                      {formatDayMonth(task.dueDate)}
                                    </span>
                                  </div>

                                  {/* One-click move controls */}
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={!prevStatus}
                                      onClick={() => prevStatus && moveTaskStatus(task.id, prevStatus)}
                                      aria-label={
                                        prevStatus
                                          ? `Move to ${STATUS_LABELS[prevStatus]}`
                                          : 'First column'
                                      }
                                      title={prevStatus ? `Move to ${STATUS_LABELS[prevStatus]}` : undefined}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded border border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary disabled:opacity-35 disabled:pointer-events-none transition-colors"
                                    >
                                      <ChevronLeft className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!nextStatus}
                                      onClick={() => nextStatus && moveTaskStatus(task.id, nextStatus)}
                                      aria-label={
                                        nextStatus
                                          ? `Move to ${STATUS_LABELS[nextStatus]}`
                                          : 'Final column'
                                      }
                                      title={nextStatus ? `Move to ${STATUS_LABELS[nextStatus]}` : undefined}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded border border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary disabled:opacity-35 disabled:pointer-events-none transition-colors"
                                    >
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </motion.article>
                            );
                          })}
                        </AnimatePresence>

                        {colTasks.length === 0 && (
                          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-strong/70 px-3 py-8 text-center">
                            <p className="text-xs text-ink-muted">No tasks in {col.label}</p>
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            </LayoutGroup>
          </motion.div>
        ) : (
          <motion.div
            key="list-view"
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {filteredTasks.length === 0 ? (
              <EmptyState
                icon={<CheckSquare className="h-5 w-5" />}
                title="No matching tasks"
                description="Adjust your search term or clear active filters to see chamber tasks."
                action={
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-subtle bg-surface-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        <th className="px-4 py-3">Task</th>
                        <th className="px-4 py-3">Matter</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Priority</th>
                        <th className="px-4 py-3">Assignee</th>
                        <th className="px-4 py-3">Checklist</th>
                        <th className="px-4 py-3 text-right">Due Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle">
                      {filteredTasks.map((task) => {
                        const assignee = getAdvocateById(task.assigneeId);
                        const isOverdue = task.status !== 'done' && task.dueDate < CAUSE_LIST_TODAY;
                        return (
                          <tr
                            key={task.id}
                            className="transition-colors hover:bg-surface-subtle/50"
                          >
                            <td className="px-4 py-3 max-w-[340px]">
                              <div className="flex items-start gap-2.5">
                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      'font-medium leading-snug',
                                      task.status === 'done'
                                        ? 'line-through text-ink-muted'
                                        : 'text-ink-primary'
                                    )}
                                  >
                                    {task.title}
                                  </p>
                                  <span className="code-id text-[11px] text-ink-muted">{task.id}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openMatterDrawer(task.matterId)}
                                className="code-id inline-flex items-center rounded bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-secondary hover:bg-accent-soft hover:text-accent transition-colors"
                              >
                                {task.matterId}
                              </button>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <StatusBadge status={task.status} size="xs" />
                                <select
                                  aria-label={`Change status for ${task.title}`}
                                  value={task.status}
                                  onChange={(e) => moveTaskStatus(task.id, e.target.value as TaskStatus)}
                                  className="rounded border border-subtle bg-surface px-1.5 py-0.5 text-[11px] text-ink-secondary hover:border-strong focus:border-accent focus:outline-none"
                                >
                                  {STATUS_ORDER.map((st) => (
                                    <option key={st} value={st}>
                                      {STATUS_LABELS[st]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <PriorityBadge priority={task.priority} size="xs" />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <Avatar name={assignee.name} initials={assignee.initials} size="xs" />
                                <span className="text-xs text-ink-secondary">{assignee.shortName}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap tabular-nums text-xs text-ink-secondary">
                              {task.checklistCompleted}/{task.checklistTotal}
                            </td>
                            <td
                              className={cn(
                                'px-4 py-3 text-right whitespace-nowrap tabular-nums text-xs',
                                isOverdue ? 'font-semibold text-rose-status' : 'text-ink-secondary'
                              )}
                            >
                              {formatDayMonth(task.dueDate)}
                              <span className="block text-[11px] font-normal text-ink-muted">
                                {formatRelativeDay(task.dueDate)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Task"
        description="Assign a drafting, research, filing, or courtroom preparation action item."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="new-task-form">
              Create Task
            </Button>
          </>
        }
      >
        <form id="new-task-form" onSubmit={handleCreateTask} className="space-y-4">
          <Input
            label="Task Title"
            placeholder="e.g., Draft rejoinder affidavit for W.P.(C) 4821/2025"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (formError) setFormError('');
            }}
            required
          />

          <Textarea
            label="Description"
            placeholder="Include annexure references, filing deadlines, or bench directions…"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Linked Matter"
              value={newMatterId}
              onChange={(e) => setNewMatterId(e.target.value as MatterId)}
              options={MATTERS.map((m) => ({
                value: m.id,
                label: `${m.id} · ${m.shortTitle}`,
              }))}
            />
            <Select
              label="Assignee"
              value={newAssigneeId}
              onChange={(e) => setNewAssigneeId(e.target.value as AdvocateId)}
              options={TEAM.map((adv) => ({
                value: adv.id,
                label: `${adv.shortName} (${adv.role})`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
              options={STATUS_ORDER.map((st) => ({ value: st, label: STATUS_LABELS[st] }))}
            />
            <Select
              label="Priority"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              options={[
                { value: 'urgent', label: 'Urgent' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
            />
            <Select
              label="Tag"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value as TaskTag)}
              options={ALL_TAGS.map((t) => ({ value: t, label: t }))}
            />
          </div>

          <Input
            label="Due Date"
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            required
          />

          {formError && <p className="text-xs font-medium text-rose-status">{formError}</p>}
        </form>
      </Modal>
    </div>
  );
}
