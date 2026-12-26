export * from '../types/legal';

export { TEAM, TEAM_BY_ID } from './team';
export { CLIENTS, CLIENTS_BY_ID } from './clients';
export { MATTERS, MATTERS_BY_ID } from './matters';
export { CAUSE_LIST, CAUSE_LIST_DAYS, CAUSE_LIST_TODAY } from './causeList';
export { DISPLAY_BOARDS } from './displayBoard';
export { CALENDAR_EVENTS } from './calendarEvents';
export { TASKS } from './tasks';
export { DOCUMENTS } from './documents';
export { CASE_POINTS } from './casePoints';
export { HEARING_SCHEDULE, HEARING_WORKSPACES } from './hearings';
export { AI_CONVERSATIONS, DRAFTING_TEMPLATES } from './ai';
export { NOTIFICATIONS } from './notifications';

import type {
  Advocate,
  AdvocateId,
  CasePoint,
  Client,
  ClientId,
  DashboardKPIs,
  DocumentFolderId,
  DocumentItem,
  HearingWorkspace,
  LegalTask,
  Matter,
  MatterId,
  MatterStage,
  PracticeArea,
} from '../types/legal';

import { TEAM_BY_ID } from './team';
import { CLIENTS, CLIENTS_BY_ID } from './clients';
import { MATTERS, MATTERS_BY_ID } from './matters';
import { CAUSE_LIST, CAUSE_LIST_TODAY } from './causeList';
import { TASKS } from './tasks';
import { DOCUMENTS } from './documents';
import { CASE_POINTS } from './casePoints';
import { HEARING_WORKSPACES } from './hearings';
import { NOTIFICATIONS } from './notifications';

/** Formats a 16-char canonical CNR (DLHC010148292025) as DLHC01-014829-2025 for readability */
export function formatCNR(cnr: string): string {
  const clean = cnr.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length !== 16) return clean;
  return `${clean.slice(0, 6)}-${clean.slice(6, 12)}-${clean.slice(12, 16)}`;
}

export function getMatterById(id: MatterId): Matter {
  return MATTERS_BY_ID[id];
}

export function getClientById(id: ClientId): Client {
  return CLIENTS_BY_ID[id];
}

export function getAdvocateById(id: AdvocateId): Advocate {
  return TEAM_BY_ID[id];
}

export function getMattersForClient(clientId: ClientId): Matter[] {
  return MATTERS.filter((m) => m.clientId === clientId);
}

export function getTasksForMatter(matterId: MatterId): LegalTask[] {
  return TASKS.filter((t) => t.matterId === matterId);
}

export function getDocumentsForMatter(matterId: MatterId): DocumentItem[] {
  return DOCUMENTS.filter((d) => d.matterId === matterId && d.folder !== 'trash');
}

export function getDocumentsByFolder(folder: DocumentFolderId): DocumentItem[] {
  return DOCUMENTS.filter((d) => d.folder === folder);
}

export function getCasePointsForMatter(matterId: MatterId): CasePoint[] {
  return CASE_POINTS.filter((cp) => cp.matterId === matterId);
}

export function getWorkspaceForMatter(matterId: MatterId): HearingWorkspace | undefined {
  return HEARING_WORKSPACES.find((w) => w.matterId === matterId);
}

export function getDashboardKPIs(): DashboardKPIs {
  const openMatters = MATTERS.filter((m) => m.status !== 'Disposed' && m.status !== 'Archived');
  const urgentMatters = MATTERS.filter((m) => m.status === 'Urgent');
  const reservedForOrders = MATTERS.filter((m) => m.status === 'Reserved for Orders');
  const listedToday = CAUSE_LIST.filter((c) => c.date === CAUSE_LIST_TODAY);

  // Upcoming 7 days from 2026-12-26 (exclusive of today, through 2027-01-02)
  const upcomingHearings7d = openMatters.filter(
    (m) => m.nextHearingDate > CAUSE_LIST_TODAY && m.nextHearingDate <= '2027-01-02'
  ).length;

  const pendingConflictChecks = MATTERS.filter((m) => m.conflictCheck === 'Pending').length;
  const flaggedConflictChecks = MATTERS.filter((m) => m.conflictCheck === 'Flagged').length;

  const avgReadinessScore = Math.round(
    HEARING_WORKSPACES.reduce((sum, w) => sum + w.readinessScore, 0) /
      Math.max(1, HEARING_WORKSPACES.length)
  );

  const openTasks = TASKS.filter((t) => t.status !== 'done').length;
  const overdueTasks = TASKS.filter(
    (t) => t.status !== 'done' && t.dueDate < CAUSE_LIST_TODAY
  ).length;

  const activeClients = CLIENTS.filter((c) => c.activeMatterCount > 0).length;
  const unreadNotifications = NOTIFICATIONS.filter((n) => !n.read).length;

  return {
    activeMatters: openMatters.length,
    urgentMatters: urgentMatters.length,
    listedToday: listedToday.length,
    upcomingHearings7d,
    reservedForOrders: reservedForOrders.length,
    pendingConflictChecks,
    flaggedConflictChecks,
    avgReadinessScore,
    openTasks,
    overdueTasks,
    activeClients,
    unreadNotifications,
  };
}

export function getMattersByStageChartData(): Array<{ stage: MatterStage; count: number }> {
  const order: MatterStage[] = [
    'Admission',
    'Notice Issued',
    'Pleadings Complete',
    'Framing of Issues',
    'Evidence',
    'Arguments',
    'Final Disposal',
    'Order Reserved',
    'Disposed',
  ];
  return order.map((stage) => ({
    stage,
    count: MATTERS.filter((m) => m.stage === stage).length,
  }));
}

export function getMattersByPracticeAreaChartData(): Array<{ area: PracticeArea; count: number }> {
  const areas: PracticeArea[] = [
    'Writ',
    'Commercial',
    'Arbitration',
    'Criminal',
    'Civil',
    'Consumer',
    'Insolvency',
  ];
  return areas.map((area) => ({
    area,
    count: MATTERS.filter((m) => m.practiceArea === area).length,
  }));
}

export function getCourtDistributionChartData(): Array<{ court: string; count: number }> {
  const counts = new Map<string, number>();
  for (const m of MATTERS) {
    const shortName =
      m.court === 'Supreme Court of India'
        ? 'Supreme Court'
        : m.court === 'High Court of Delhi'
          ? 'Delhi HC'
          : m.court === 'High Court of Judicature at Bombay'
            ? 'Bombay HC'
            : m.court === 'Rajasthan High Court (Jaipur Bench)'
              ? 'Rajasthan HC'
              : m.court === 'Allahabad High Court (Lucknow Bench)'
                ? 'Allahabad HC'
                : m.court === 'Jharkhand High Court (Ranchi)'
                  ? 'Jharkhand HC'
                  : m.court === 'High Court of Orissa'
                    ? 'Orissa HC'
                    : m.court;
    counts.set(shortName, (counts.get(shortName) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([court, count]) => ({ court, count }))
    .sort((a, b) => b.count - a.count);
}

export function getOpenVsDisposedChartData(): Array<{ name: string; value: number }> {
  const open = MATTERS.filter((m) => m.status === 'Active' || m.status === 'Urgent').length;
  const reserved = MATTERS.filter((m) => m.status === 'Reserved for Orders').length;
  const closed = MATTERS.filter((m) => m.status === 'Disposed' || m.status === 'Archived').length;
  return [
    { name: 'Active & Urgent', value: open },
    { name: 'Reserved for Orders', value: reserved },
    { name: 'Disposed / Archived', value: closed },
  ];
}

export function getMonthlyFilingsChartData(): Array<{ month: string; filed: number; disposed: number }> {
  return [
    { month: 'Jul', filed: 4, disposed: 1 },
    { month: 'Aug', filed: 3, disposed: 2 },
    { month: 'Sep', filed: 5, disposed: 2 },
    { month: 'Oct', filed: 4, disposed: 1 },
    { month: 'Nov', filed: 6, disposed: 3 },
    { month: 'Dec', filed: 5, disposed: 2 },
  ];
}

export function getTodayCauseList() {
  return CAUSE_LIST.filter((c) => c.date === CAUSE_LIST_TODAY);
}

export function getUrgentTasks(limit = 5): LegalTask[] {
  const priorityWeight: Record<LegalTask['priority'], number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return TASKS.filter((t) => t.status !== 'done')
    .sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority] || a.dueDate.localeCompare(b.dueDate))
    .slice(0, limit);
}

export function getProximityAlertCount(): number {
  return CAUSE_LIST.filter((c) => c.date === CAUSE_LIST_TODAY && c.status === 'Yellow Alert').length;
}
