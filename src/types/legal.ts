export type AdvocateId =
  | 'ADV-001'
  | 'ADV-002'
  | 'ADV-003'
  | 'ADV-004'
  | 'ADV-005'
  | 'ADV-006';

export type ClientId =
  | 'CLI-001'
  | 'CLI-002'
  | 'CLI-003'
  | 'CLI-004'
  | 'CLI-005'
  | 'CLI-006'
  | 'CLI-007'
  | 'CLI-008'
  | 'CLI-009'
  | 'CLI-010'
  | 'CLI-011'
  | 'CLI-012';

export type MatterId =
  | 'MAT-001'
  | 'MAT-002'
  | 'MAT-003'
  | 'MAT-004'
  | 'MAT-005'
  | 'MAT-006'
  | 'MAT-007'
  | 'MAT-008'
  | 'MAT-009'
  | 'MAT-010'
  | 'MAT-011'
  | 'MAT-012'
  | 'MAT-013'
  | 'MAT-014'
  | 'MAT-015'
  | 'MAT-016'
  | 'MAT-017'
  | 'MAT-018';

export type AdvocateRole =
  | 'Senior Partner'
  | 'Partner'
  | 'Principal Associate'
  | 'Litigation Associate'
  | 'Senior Clerk'
  | 'Legal Ops Lead';

export interface Advocate {
  id: AdvocateId;
  name: string;
  shortName: string;
  role: AdvocateRole;
  barEnrollmentId: string;
  initials: string;
  email: string;
  phone: string;
  avatarColor: string;
  practiceFocus: PracticeArea[];
  courts: CourtEstablishmentName[];
  chamberRoom: string;
}

export type ClientSegment = 'Corporate' | 'Enterprise' | 'NBFC' | 'Individual';
export type PortalAccessStatus = 'Active' | 'Invited' | 'Disabled';
export type RetainerType =
  | 'Annual Litigation Retainer'
  | 'Panel Counsel'
  | 'Matter-Based Fee'
  | 'Fixed-Fee Advisory'
  | 'Pro Bono / Senior Reference';

export interface Client {
  id: ClientId;
  name: string;
  segment: ClientSegment;
  primaryContact: string;
  designation?: string;
  gstin?: string;
  cin?: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  city: string;
  state: string;
  activeMatterCount: number;
  totalMatterCount: number;
  portalAccess: PortalAccessStatus;
  retainerType: RetainerType;
  leadAdvocateId: AdvocateId;
  onboardedDate: string;
  notes: string;
}

export type CourtEstablishmentName =
  | 'Supreme Court of India'
  | 'High Court of Delhi'
  | 'High Court of Judicature at Bombay'
  | 'Rajasthan High Court (Jaipur Bench)'
  | 'Allahabad High Court (Lucknow Bench)'
  | 'Jharkhand High Court (Ranchi)'
  | 'High Court of Orissa'
  | 'NCLT Mumbai'
  | 'DRT-I Delhi'
  | 'NCDRC New Delhi'
  | 'Saket District Court';

export type CourtLevel = 'Supreme Court' | 'High Court' | 'Tribunal' | 'District Court';

export type PracticeArea =
  | 'Writ'
  | 'Civil'
  | 'Criminal'
  | 'Commercial'
  | 'Insolvency'
  | 'Arbitration'
  | 'Consumer';

export type MatterStatus =
  | 'Active'
  | 'Urgent'
  | 'Reserved for Orders'
  | 'Disposed'
  | 'Archived';

export type MatterStage =
  | 'Admission'
  | 'Notice Issued'
  | 'Pleadings Complete'
  | 'Framing of Issues'
  | 'Evidence'
  | 'Arguments'
  | 'Final Disposal'
  | 'Order Reserved'
  | 'Disposed';

export type ConflictCheckStatus = 'Cleared' | 'Pending' | 'Flagged';

export type TimelineEventKind = 'filing' | 'order' | 'hearing' | 'notice' | 'compliance';

export interface MatterTimelineEvent {
  id: string;
  date: string;
  kind: TimelineEventKind;
  title: string;
  summary: string;
  orderNumber?: string;
}

export interface Matter {
  id: MatterId;
  title: string;
  shortTitle: string;
  cnr: string;
  filingNumber: string;
  court: CourtEstablishmentName;
  courtLevel: CourtLevel;
  courtHall: string;
  itemNumber?: number;
  coram: string;
  petitioner: string;
  respondent: string;
  ourSide: 'Petitioner' | 'Respondent' | 'Appellant' | 'Claimant' | 'Complainant';
  practiceArea: PracticeArea;
  status: MatterStatus;
  stage: MatterStage;
  filingDate: string;
  nextHearingDate: string;
  lastHearingDate: string;
  nextHearingPurpose: HearingPurpose;
  lastOrderSummary: string;
  liveTracking: boolean;
  pinned: boolean;
  conflictCheck: ConflictCheckStatus;
  conflictNote?: string;
  opposingCounsel: string;
  opposingFirm?: string;
  claimValueInr?: string;
  clientId: ClientId;
  leadAdvocateId: AdvocateId;
  teamIds: AdvocateId[];
  tags: string[];
  timeline: MatterTimelineEvent[];
}

export type CauseListType = 'Daily' | 'Supplementary';

export type CauseListStatus =
  | 'Listed'
  | 'Yellow Alert'
  | 'In Session'
  | 'Passed Over'
  | 'Adjourned';

export type AlertChannel = 'WhatsApp' | 'Email' | 'Push';

export interface CauseListEntry {
  id: string;
  date: string; // YYYY-MM-DD (2026-12-21 .. 2026-12-27)
  dayLabel: string;
  matterId: MatterId;
  filingNumber: string;
  cnr: string;
  caseTitle: string;
  court: CourtEstablishmentName;
  courtHall: string;
  bench: string;
  itemNo: number;
  listType: CauseListType;
  purpose: HearingPurpose;
  status: CauseListStatus;
  sessionSlot: 'Morning (10:30 AM)' | 'Post-Lunch (02:15 PM)' | 'Urgent Mentioning (10:00 AM)';
  isMyMatter: boolean;
  advocateIds: AdvocateId[];
  alertChannels: AlertChannel[];
  note?: string;
}

export type DisplayBoardStatus =
  | 'In Session'
  | 'Passing Over'
  | 'Rising for Lunch'
  | 'Adjourned'
  | 'Closed';

export interface DisplayBoardCourtroom {
  id: string;
  courtHall: string;
  bench: string;
  listType: CauseListType;
  currentItem: number;
  currentCaseTitle: string;
  currentFilingNo: string;
  nextItem: number;
  status: DisplayBoardStatus;
  itemsRemainingToday: number;
  myMatterId?: MatterId;
  myMatterItem?: number;
  myMatterTitle?: string;
  proximityAlert: boolean;
  updatedAt: string;
}

export interface DisplayBoardEstablishment {
  id: string;
  court: CourtEstablishmentName;
  city: string;
  shortName: string;
  syncState: 'Live' | 'Reconnecting' | 'Closed';
  lastSyncedAt: string;
  nextSessionDate: string;
  nextSessionTime: string;
  noticeBanner?: string;
  courtrooms: DisplayBoardCourtroom[];
}

export type CalendarEventType =
  | 'hearing'
  | 'filing'
  | 'conference'
  | 'order'
  | 'mediation';

export interface CalendarEvent {
  id: string;
  title: string;
  type: CalendarEventType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  allDay?: boolean;
  matterId: MatterId;
  advocateIds: AdvocateId[];
  location: string;
  description: string;
  status: 'Confirmed' | 'Tentative' | 'Completed';
}

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskTag =
  | 'Drafting'
  | 'Research'
  | 'Filing'
  | 'Evidence'
  | 'Client'
  | 'Court';

export interface LegalTask {
  id: string; // TSK-2026-001
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  matterId: MatterId;
  assigneeId: AdvocateId;
  reviewerId?: AdvocateId;
  dueDate: string;
  estimatedHours: number;
  tags: TaskTag[];
  checklistCompleted: number;
  checklistTotal: number;
  createdAt: string;
}

export type DocumentFolderId =
  | 'my-drive'
  | 'cases'
  | 'firm'
  | 'miscellaneous'
  | 'shared'
  | 'trash';

export type DocumentKind = 'folder' | 'file';

export type DocumentCategory =
  | 'Vakalatnama'
  | 'Writ Petition'
  | 'Affidavit'
  | 'Certified Copy of Order'
  | 'Reply'
  | 'Legal Notice'
  | 'Arbitration Agreement'
  | 'Board Resolution'
  | 'Rejoinder'
  | 'Evidence Index'
  | 'Synopsis & Dates'
  | 'Written Statement'
  | 'Judgment'
  | 'Folder'
  | 'SOP / Template';

export type FileFormat = 'PDF' | 'DOCX' | 'XLSX' | 'PNG' | 'FOLDER';

export interface DocumentItem {
  id: string; // DOC-2026-001
  name: string;
  kind: DocumentKind;
  folder: DocumentFolderId;
  category: DocumentCategory;
  format: FileFormat;
  sizeLabel: string;
  sizeBytes: number;
  matterId?: MatterId;
  clientId?: ClientId;
  addedById: AdvocateId;
  sharedWithIds?: AdvocateId[];
  updatedAt: string;
  version?: string;
  signed?: boolean;
  originPath?: string; // populated for trash items
  deletedAt?: string;
  itemCount?: number; // populated for folders
  summary: string;
}

export type CasePointType = 'Factual' | 'Argument' | 'Precedent' | 'Relief Sought';
export type CasePointStrength = 'High' | 'Medium';

export interface CasePoint {
  id: string; // CP-2026-001
  title: string;
  type: CasePointType;
  strength: CasePointStrength;
  matterId: MatterId;
  statement: string;
  statuteOrCitation: string;
  linkedDocIds: string[];
  authorId: AdvocateId;
  updatedAt: string;
  verified: boolean;
}

export type HearingPurpose =
  | 'Admission'
  | 'Final Arguments'
  | 'Framing of Issues'
  | 'Evidence / Cross-Examination'
  | 'Interim Relief'
  | 'Pronouncement of Orders'
  | 'Notice / Service Report'
  | 'Final Disposal'
  | 'Compliance / Directions'
  | 'Mentioning';

export type HearingBucket = 'today' | 'upcoming' | 'past';

export interface HearingScheduleEntry {
  id: string;
  matterId: MatterId;
  filingNumber: string;
  cnr: string;
  caseTitle: string;
  court: CourtEstablishmentName;
  courtHall: string;
  coram: string;
  date: string; // YYYY-MM-DD
  time: string;
  itemNo?: number;
  listType: CauseListType;
  purpose: HearingPurpose;
  bucket: HearingBucket;
  status: 'Scheduled' | 'Listed Today' | 'Order Uploaded' | 'Adjourned' | 'Order Reserved' | 'Disposed';
  advocateId: AdvocateId;
  orderPdfDocId?: string;
  orderSummary?: string;
}

export interface ReadinessBreakdown {
  briefs: number;
  casePoints: number;
  documents: number;
  authorities: number;
  witnesses: number;
}

export interface WorkspaceChecklistItem {
  id: string;
  label: string;
  category: keyof ReadinessBreakdown;
  done: boolean;
  ownerId: AdvocateId;
}

export interface HearingWorkspace {
  id: string;
  matterId: MatterId;
  hearingDate: string;
  relativeDateLabel: string;
  court: CourtEstablishmentName;
  courtHall: string;
  coram: string;
  purpose: HearingPurpose;
  readinessScore: number; // 0..100
  breakdown: ReadinessBreakdown;
  clientName: string;
  clientCounselId: AdvocateId;
  defendantName: string;
  defendantCounsel: string;
  briefSummary: string;
  keyRiskNote: string;
  checklist: WorkspaceChecklistItem[];
  lastUpdatedAt: string;
}

export interface AICitation {
  id: string;
  label: string;
  sourceType: 'Case Law' | 'Statute' | 'Matter Document' | 'Order';
  reference: string;
  matterId?: MatterId;
}

export interface AIConversationSample {
  id: string;
  title: string;
  matterId: MatterId;
  prompt: string;
  response: string;
  citations: AICitation[];
  followUpPrompts: string[];
  modelNote: string;
  timestamp: string;
}

export type DraftingTemplateId =
  | 'TPL-001'
  | 'TPL-002'
  | 'TPL-003'
  | 'TPL-004'
  | 'TPL-005'
  | 'TPL-006';

export interface DraftingTemplate {
  id: DraftingTemplateId;
  title: string;
  shortTitle: string;
  category: 'Pleading' | 'Notice' | 'Bail' | 'Authorization' | 'Briefing' | 'Arbitration';
  statuteRef: string;
  estimatedTime: string;
  description: string;
  defaultMatterId: MatterId;
  requiredFields: string[];
  sampleDraft: string;
}

export type NotificationCategory =
  | 'cause_list'
  | 'display_board'
  | 'task'
  | 'order'
  | 'ai'
  | 'system';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  timestamp: string;
  relativeTime: string;
  read: boolean;
  priority: 'urgent' | 'normal';
  route: string;
  matterId?: MatterId;
}

export interface DashboardKPIs {
  activeMatters: number;
  urgentMatters: number;
  listedToday: number;
  upcomingHearings7d: number;
  reservedForOrders: number;
  pendingConflictChecks: number;
  flaggedConflictChecks: number;
  avgReadinessScore: number;
  openTasks: number;
  overdueTasks: number;
  activeClients: number;
  unreadNotifications: number;
}
