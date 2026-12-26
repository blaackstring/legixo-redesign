import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  Download,
  FileCheck2,
  FileSignature,
  FileText,
  FolderPlus,
  Gavel,
  Scale,
  ShieldAlert,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  DRAFTING_TEMPLATES,
  MATTERS,
  MATTERS_BY_ID,
  TEAM_BY_ID,
  formatCNR,
  type DraftingTemplate,
  type DraftingTemplateId,
  type Matter,
  type MatterId,
} from '@/data';
import { useAppState } from '@/context';
import { EASE_OUT_EXPO, copyToClipboard } from '@/lib';
import { Badge, Button, Select, Textarea } from '@/components/ui';

type ToneOption =
  | 'Formal Court Filing'
  | 'Firm Statutory Notice'
  | 'Concise Briefing Note'
  | 'Commercial Counsel';

const TONE_OPTIONS: ToneOption[] = [
  'Formal Court Filing',
  'Firm Statutory Notice',
  'Concise Briefing Note',
  'Commercial Counsel',
];

const QUICK_INSTRUCTIONS = [
  'Emphasize limitation compliance',
  'Include prayer for interim stay',
  'Cite governing Supreme Court precedent',
  'Add strict 15-day cure window',
];

const CATEGORY_ICON: Record<DraftingTemplate['category'], React.ComponentType<{ className?: string }>> = {
  Authorization: FileSignature,
  Notice: ShieldAlert,
  Pleading: FileText,
  Bail: Gavel,
  Briefing: FileCheck2,
  Arbitration: Scale,
};

function synthesizeDraft(
  template: DraftingTemplate,
  matter: Matter,
  tone: ToneOption,
  instructions: string
): string {
  const lead = TEAM_BY_ID[matter.leadAdvocateId];
  const teamNames = matter.teamIds
    .map((id) => TEAM_BY_ID[id])
    .filter(Boolean)
    .map((adv) => `${adv.name} (${adv.barEnrollmentId})`)
    .join('\n');

  const upperCourt = matter.court.toUpperCase();
  const formattedCnr = formatCNR(matter.cnr);
  const cleanedInstructions = instructions.trim();

  const toneLine: Record<ToneOption, string> = {
    'Formal Court Filing': 'Prepared in formal court-ready filing format.',
    'Firm Statutory Notice': 'Framed with firm statutory demand language and reservation of rights.',
    'Concise Briefing Note': 'Structured as a crisp partner & counsel hearing briefing note.',
    'Commercial Counsel': 'Tailored for commercial bench precision and monetary quantification.',
  };

  const instructionsBlock = cleanedInstructions
    ? [
        '',
        'COUNSEL DRAFTING DIRECTIVES INCORPORATED:',
        `- ${cleanedInstructions.split('\n').join('\n- ')}`,
      ].join('\n')
    : '';

  if (template.id === 'TPL-001') {
    return [
      `BEFORE THE HON'BLE ${upperCourt}`,
      `(${matter.courtHall})`,
      '',
      `${matter.filingNumber}`,
      `CNR: ${formattedCnr}`,
      '',
      'IN THE MATTER OF:',
      `${matter.petitioner}                                  ... ${matter.ourSide === 'Respondent' ? 'Petitioner' : matter.ourSide}`,
      '        VERSUS',
      `${matter.respondent}                                  ... Respondent(s)`,
      '',
      'VAKALATNAMA',
      '',
      `KNOW ALL MEN by these presents that the ${matter.ourSide} in the above-captioned proceedings (${matter.filingNumber}), do hereby appoint and retain:`,
      '',
      teamNames || `${lead.name} (${lead.barEnrollmentId})`,
      `Deshmukh Chambers · ${lead.chamberRoom}`,
      `Email: ${lead.email} | Phone: ${lead.phone}`,
      '',
      'to be the Advocate(s) on Record to appear, act, plead, sign pleadings, inspect records, file interlocutory applications, and prosecute or defend the aforesaid matter before this Hon\'ble Forum.',
      '',
      'We hereby ratify and confirm all lawful acts done by the said Advocate(s) in pursuance of this authority.',
      '',
      `Coram Ref: ${matter.coram}`,
      `Tone / Style: ${tone} — ${toneLine[tone]}`,
      instructionsBlock,
      '',
      'IN WITNESS WHEREOF, executed on this 26th day of December, 2026.',
      '',
      `[${matter.ourSide} / Authorised Signatory]        [Accepted — ${lead.name}]`,
      `Welfare Stamp Placeholder: Rs. 25/-              Enrollment: ${lead.barEnrollmentId}`,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  if (template.id === 'TPL-002') {
    return [
      'BY SPEED POST / REGISTERED A.D. & OFFICIAL EMAIL',
      'Date: 26 December 2026',
      '',
      'TO:',
      `${matter.respondent}`,
      `Through Counsel / Authorised Officer (${matter.opposingCounsel})`,
      '',
      `SUBJECT: STATUTORY DEMAND NOTICE UNDER SECTION 138(b), NEGOTIABLE INSTRUMENTS ACT, 1881`,
      `Ref.: ${matter.filingNumber} | CNR: ${formattedCnr}`,
      '',
      'Dear Sirs/Madams,',
      '',
      `Under instructions from and on behalf of our client, ${matter.petitioner} ("Our Client"), we serve this statutory demand notice (${tone}):`,
      '',
      `1. In discharge of legally enforceable debt/liability ${matter.claimValueInr ? `valued at ${matter.claimValueInr}` : '(as per ledger statement annexed)'}, payment instruments were issued in favour of Our Client.`,
      '2. Upon presentation within validity, the instruments were returned dishonoured with the bank memo remark "Funds Insufficient / Payment Stopped".',
      '3. You are hereby called upon to remit the dishonoured amount within 15 (fifteen) days from receipt of this notice.',
      `4. Failing compliance, Our Client shall initiate proceedings under Section 138 read with Section 141 of the Negotiable Instruments Act, 1881 before the competent Court at ${matter.court}, at your sole risk and cost.`,
      instructionsBlock,
      '',
      'A copy of this notice is preserved in our chamber records.',
      '',
      'Sd/-',
      `${lead.name} (${lead.barEnrollmentId})`,
      `Deshmukh Chambers · ${lead.email}`,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  if (template.id === 'TPL-003') {
    return [
      `BEFORE THE HON'BLE ${upperCourt}`,
      `(${matter.courtHall})`,
      '',
      `${matter.filingNumber} | CNR: ${formattedCnr}`,
      `Coram: ${matter.coram}`,
      '',
      `${matter.petitioner}                                  ... Plaintiff / Petitioner`,
      '        VERSUS',
      `${matter.respondent}                                  ... Defendant / Respondent`,
      '',
      'WRITTEN STATEMENT (ORDER VIII RULE 1 CPC)',
      '',
      `I. PRELIMINARY OBJECTIONS (${tone})`,
      '1. The suit/petition suppresses material contemporaneous correspondence and fails to reconcile admitted ledger credits.',
      '2. Statutory pre-institution timelines and limitation compliance require strict proof under applicable provisions.',
      '',
      'II. PARAWISE REPLY ON MERITS',
      `- Brief Context: ${matter.lastOrderSummary}`,
      `- Claim / Dispute Value: ${matter.claimValueInr ?? 'As pleaded in plaint annexures'}`,
      `- Opposing Counsel: ${matter.opposingCounsel}${matter.opposingFirm ? ` (${matter.opposingFirm})` : ''}`,
      '- Specific denials and annexure cross-references to be finalised prior to verification.',
      instructionsBlock,
      '',
      'III. PRAYER',
      'It is most respectfully prayed that this Hon\'ble Court dismiss the disputed claims with costs and pass such further orders as deemed just and proper.',
      '',
      '[Verification & Statement of Truth under Order VI Rule 15A CPC appended separately]',
      `Filed through: ${lead.name} (${lead.barEnrollmentId})`,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  if (template.id === 'TPL-004') {
    return [
      `BEFORE THE HON'BLE ${upperCourt}`,
      `(${matter.courtHall})`,
      '',
      `${matter.filingNumber} | CNR: ${formattedCnr}`,
      `Coram: ${matter.coram}`,
      '',
      `IN THE MATTER OF: ${matter.petitioner} v. ${matter.respondent}`,
      '',
      'APPLICATION FOR BAIL UNDER SECTION 483, BNSS, 2023',
      '(Corresponding to erstwhile Section 439 CrPC)',
      '',
      `MOST RESPECTFULLY SHOWETH (${tone}):`,
      '1. The Applicant is a law-abiding citizen with deep roots in society and zero prior criminal antecedents.',
      '2. The gravamen of the dispute arises from documented commercial/contractual transactions; documentary records are already on file.',
      '3. Triple Test Compliance: No flight risk, zero likelihood of tampering with evidence, and complete undertaking to cooperate with investigation and trial.',
      `4. Last recorded court note: ${matter.lastOrderSummary}`,
      instructionsBlock,
      '',
      'PRAYER',
      'Enlarge the Applicant on regular bail on such terms and conditions as this Hon\'ble Court deems fit in the interest of justice.',
      '',
      `Filed through: ${lead.name} (${lead.barEnrollmentId})`,
      'Date: 26 December 2026',
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  if (template.id === 'TPL-005') {
    const timelineLines = matter.timeline.map(
      (evt) => `  ${evt.date}  |  ${evt.title} — ${evt.summary}`
    );
    return [
      `BEFORE THE HON'BLE ${upperCourt}`,
      `${matter.filingNumber} | CNR: ${formattedCnr}`,
      `Coram: ${matter.coram}`,
      '',
      `${matter.petitioner} v. ${matter.respondent}`,
      '',
      'SYNOPSIS & LIST OF DATES',
      '',
      `I. SYNOPSIS (${tone})`,
      `1. Practice Area: ${matter.practiceArea} · Current Stage: ${matter.stage}`,
      `2. Counsel on Record: ${lead.name} | Opposing: ${matter.opposingCounsel}`,
      `3. Latest Position: ${matter.lastOrderSummary}`,
      `4. Next Purpose: ${matter.nextHearingPurpose} (${matter.nextHearingDate})`,
      instructionsBlock,
      '',
      'II. CHRONOLOGICAL LIST OF DATES & EVENTS',
      ...(timelineLines.length > 0
        ? timelineLines
        : [`  ${matter.filingDate}  |  Matter instituted before ${matter.court}`]),
      '',
      `Prepared by: ${lead.name} (${lead.barEnrollmentId})`,
      'Deshmukh Chambers · New Delhi',
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  // Default / Sec. 21 Arbitration Notice (TPL-006)
  return [
    'BY SPEED POST / COURIER & OFFICIAL EMAIL',
    'Date: 26 December 2026',
    '',
    'TO:',
    `${matter.respondent}`,
    `Copy to Counsel: ${matter.opposingCounsel}`,
    '',
    'SUBJECT: NOTICE INVOKING ARBITRATION UNDER SECTION 21 OF THE ARBITRATION & CONCILIATION ACT, 1996',
    `Linked Matter Ref.: ${matter.filingNumber} | CNR: ${formattedCnr}`,
    '',
    'Dear Sirs/Madams,',
    '',
    `Under instructions from our client, ${matter.petitioner} ("Claimant"), we formally invoke the dispute resolution clause in the governing agreement (${tone}):`,
    '',
    `1. Crystallised Dispute: Claims ${matter.claimValueInr ? `aggregating ${matter.claimValueInr}` : 'as set out in prior demand correspondence'} remain unresolved despite good-faith notices.`,
    '2. Formal Commencement: Pursuant to Section 21 of the Arbitration & Conciliation Act, 1996, arbitral proceedings stand commenced from receipt of this notice for all purposes including limitation.',
    `3. Proposed Seat & Forum Context: ${matter.court} jurisdiction · Reference stage: ${matter.stage}.`,
    '4. Appointment Proposal: Please confirm concurrence to a sole independent arbitrator furnishing Sixth Schedule disclosures within 30 (thirty) days of receipt hereof, failing which the Claimant shall approach the Hon\'ble Court under Section 11(6) of the Act.',
    instructionsBlock,
    '',
    'All rights, claims, interest, and legal remedies stand expressly reserved.',
    '',
    'Sd/-',
    `${lead.name} (${lead.barEnrollmentId})`,
    `Deshmukh Chambers · ${lead.email}`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

function downloadDraftTxt(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AIDraftingView() {
  const shouldReduceMotion = useReducedMotion();
  const { openAskAI, toast } = useAppState();

  const [selectedTemplateId, setSelectedTemplateId] = useState<DraftingTemplateId>(
    DRAFTING_TEMPLATES[0].id
  );
  const [selectedMatterId, setSelectedMatterId] = useState<MatterId>(
    DRAFTING_TEMPLATES[0].defaultMatterId
  );
  const [tone, setTone] = useState<ToneOption>('Formal Court Filing');
  const [instructions, setInstructions] = useState('');
  const [fullDraft, setFullDraft] = useState<string>(DRAFTING_TEMPLATES[0].sampleDraft);
  const [displayedDraft, setDisplayedDraft] = useState<string>(DRAFTING_TEMPLATES[0].sampleDraft);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [copied, setCopied] = useState(false);

  const typingTimerRef = useRef<number | null>(null);
  const generateTimerRef = useRef<number | null>(null);

  const selectedTemplate = useMemo(
    () =>
      DRAFTING_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? DRAFTING_TEMPLATES[0],
    [selectedTemplateId]
  );

  const selectedMatter = useMemo(
    () => MATTERS_BY_ID[selectedMatterId],
    [selectedMatterId]
  );

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
      if (generateTimerRef.current) window.clearTimeout(generateTimerRef.current);
    };
  }, []);

  const runReveal = (text: string) => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setFullDraft(text);
    if (shouldReduceMotion) {
      setDisplayedDraft(text);
      setIsTyping(false);
      return;
    }
    setIsTyping(true);
    setDisplayedDraft('');
    let cursor = 0;
    const chunkSize = Math.max(24, Math.ceil(text.length / 42));
    typingTimerRef.current = window.setInterval(() => {
      cursor = Math.min(text.length, cursor + chunkSize);
      setDisplayedDraft(text.slice(0, cursor));
      if (cursor >= text.length) {
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setIsTyping(false);
      }
    }, 22);
  };

  const handleSelectTemplate = (template: DraftingTemplate) => {
    setSelectedTemplateId(template.id);
    setSelectedMatterId(template.defaultMatterId);
    setEditMode(false);
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTyping(false);
    setFullDraft(template.sampleDraft);
    setDisplayedDraft(template.sampleDraft);
  };

  const handleGenerateDraft = () => {
    if (generateTimerRef.current) window.clearTimeout(generateTimerRef.current);
    setEditMode(false);
    setIsGenerating(true);
    const delay = shouldReduceMotion ? 60 : 380;
    generateTimerRef.current = window.setTimeout(() => {
      const nextText = synthesizeDraft(selectedTemplate, selectedMatter, tone, instructions);
      setIsGenerating(false);
      runReveal(nextText);
      toast({
        title: 'Draft generated',
        description: `${selectedTemplate.shortTitle} populated with ${selectedMatter.filingNumber} context.`,
        variant: 'success',
      });
    }, delay);
  };

  const handleAppendInstruction = (snippet: string) => {
    setInstructions((prev) => {
      if (prev.includes(snippet)) return prev;
      return prev.trim() ? `${prev.trim()}\n${snippet}` : snippet;
    });
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(fullDraft);
    if (ok) {
      setCopied(true);
      toast({
        title: 'Draft copied',
        description: 'Ready to paste into your filing document.',
        variant: 'success',
        duration: 2400,
      });
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownload = () => {
    const safeTemplate = selectedTemplate.shortTitle.replace(/[^A-Za-z0-9]+/g, '_');
    const safeMatter = selectedMatter.filingNumber.replace(/[^A-Za-z0-9]+/g, '_');
    downloadDraftTxt(`${safeTemplate}_${safeMatter}.txt`, fullDraft);
    toast({
      title: 'Draft downloaded',
      description: `${safeTemplate}_${safeMatter}.txt saved.`,
      variant: 'success',
    });
  };

  const handleSaveToVault = () => {
    toast({
      title: 'Saved to Documents Vault',
      description: `Stored under Cases / ${selectedMatter.filingNumber} as draft v1.0.`,
      variant: 'success',
    });
  };

  const handleRefineWithAI = () => {
    openAskAI({
      matterId: selectedMatter.id,
      matterTitle: selectedMatter.title,
      initialPrompt: `Refine this ${selectedTemplate.shortTitle} draft for ${selectedMatter.filingNumber} (${selectedMatter.court}). Tighten statutory citations under ${selectedTemplate.statuteRef} and flag any missing annexures.`,
    });
  };

  const wordCount = useMemo(() => {
    const trimmed = fullDraft.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [fullDraft]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
            AI Drafting Studio
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Generate court-ready pleadings, notices, and briefs linked directly to your matter docket.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="neutral" size="md">
            6 Indian Legal Templates
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
            onClick={handleRefineWithAI}
          >
            Open Ask AI
          </Button>
        </div>
      </div>

      {/* Split-Pane Studio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Control Rail */}
        <div className="space-y-4 lg:col-span-5 xl:col-span-4">
          {/* Template Selector Cards */}
          <div className="rounded-lg border border-subtle bg-surface p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-ink-primary">Select Template</h2>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {DRAFTING_TEMPLATES.length} formats
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {DRAFTING_TEMPLATES.map((tpl) => {
                const active = tpl.id === selectedTemplateId;
                const Icon = CATEGORY_ICON[tpl.category];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className={`group flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                      active
                        ? 'border-accent bg-accent-soft/50'
                        : 'border-subtle bg-surface hover:border-strong hover:bg-surface-hover/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                        active
                          ? 'border-accent/25 bg-accent text-accent-foreground'
                          : 'border-subtle bg-surface-subtle text-ink-secondary'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-ink-primary">
                          {tpl.shortTitle}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-ink-muted tabular-nums">
                          <Clock className="h-2.5 w-2.5" />
                          {tpl.estimatedTime}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                        {tpl.statuteRef}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matter Context + Instructions */}
          <div className="rounded-lg border border-subtle bg-surface p-4 space-y-4">
            <Select
              label="Linked Matter (auto-injects parties, court & CNR)"
              value={selectedMatterId}
              onChange={(e) => setSelectedMatterId(e.target.value as MatterId)}
              options={MATTERS.map((m) => ({
                value: m.id,
                label: `${m.filingNumber} — ${m.shortTitle}`,
              }))}
            />

            <div className="rounded-md bg-surface-subtle/70 p-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink-primary truncate">
                  {selectedMatter.court}
                </span>
                <span className="font-mono text-[10px] text-ink-muted tabular-nums shrink-0">
                  {formatCNR(selectedMatter.cnr)}
                </span>
              </div>
              <div className="text-[11px] text-ink-secondary truncate">
                {selectedMatter.petitioner} v. {selectedMatter.respondent}
              </div>
            </div>

            <Select
              label="Tone / Jurisdiction Style"
              value={tone}
              onChange={(e) => setTone(e.target.value as ToneOption)}
              options={TONE_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
            />

            <div className="space-y-2">
              <Textarea
                label="Drafting Instructions"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Add specific dates, annexure labels, relief sought, or statutory emphasis…"
                rows={3}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_INSTRUCTIONS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAppendInstruction(chip)}
                    className="rounded-full border border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary transition-colors hover:border-strong hover:text-ink-primary"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              className="w-full"
              loading={isGenerating}
              onClick={handleGenerateDraft}
              leftIcon={<Wand2 className="h-4 w-4" />}
            >
              {isGenerating ? 'Drafting Document…' : 'Generate Draft'}
            </Button>
          </div>
        </div>

        {/* Right Paper Canvas */}
        <div className="lg:col-span-7 xl:col-span-8">
          <div className="overflow-hidden rounded-lg border border-subtle bg-surface">
            {/* Document Toolbar */}
            <div className="flex flex-col gap-3 border-b border-subtle bg-surface-subtle/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-ink-primary">
                    {selectedTemplate.title}
                  </h2>
                  <Badge tone="accent" size="xs">
                    {selectedTemplate.category}
                  </Badge>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                  <span className="font-mono text-ink-secondary tabular-nums">
                    {selectedMatter.id} · {selectedMatter.filingNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{wordCount} words</span>
                  <span aria-hidden="true">·</span>
                  <span>{tone}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Button
                  variant={editMode ? 'accent-soft' : 'ghost'}
                  size="xs"
                  onClick={() => setEditMode((prev) => !prev)}
                >
                  {editMode ? 'Preview' : 'Edit'}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleCopy}
                  leftIcon={
                    copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-status" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {copied ? 'Copied' : 'Copy Draft'}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleDownload}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  .txt
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={handleSaveToVault}
                  leftIcon={<FolderPlus className="h-3.5 w-3.5" />}
                >
                  Save to Vault
                </Button>
              </div>
            </div>

            {/* Paper Surface (Themed cleanly in both Light & Dark modes) */}
            <div className="bg-canvas/70 p-4 sm:p-6">
              <motion.div
                key={`${selectedTemplateId}-${selectedMatterId}`}
                initial={shouldReduceMotion ? false : { opacity: 0.92, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mx-auto min-h-[540px] max-w-3xl rounded-lg border border-subtle bg-surface p-6 shadow-subtle sm:p-8"
              >
                {editMode ? (
                  <textarea
                    aria-label="Editable legal draft"
                    value={fullDraft}
                    onChange={(e) => {
                      setFullDraft(e.target.value);
                      setDisplayedDraft(e.target.value);
                    }}
                    className="min-h-[480px] w-full resize-y bg-transparent font-mono text-[13px] leading-7 text-ink-primary focus:outline-none"
                  />
                ) : (
                  <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-[1.75] text-ink-primary sm:text-[13px]">
                    {displayedDraft}
                    {isTyping && !shouldReduceMotion && (
                      <span
                        className="ml-0.5 inline-block h-4 w-[2px] align-middle bg-accent"
                        aria-hidden="true"
                      />
                    )}
                  </pre>
                )}
              </motion.div>
            </div>

            {/* Bottom Action Bar & Transparency Disclaimer */}
            <div className="flex flex-col gap-3 border-t border-subtle bg-surface-subtle/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-relaxed text-ink-muted">
                Draft generated for review by an enrolled advocate. Verify facts, dates, and citations before filing.
              </p>
              <Button
                variant="accent-soft"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                onClick={handleRefineWithAI}
                className="shrink-0"
              >
                Refine with Ask AI
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
