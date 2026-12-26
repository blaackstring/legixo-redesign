import type { AIConversationSample, DraftingTemplate } from '../types/legal';

export const AI_CONVERSATIONS: AIConversationSample[] = [
  {
    id: 'AI-CONV-001',
    title: 'SLP(C) 19482/2025 — Morning Argument Points',
    matterId: 'MAT-001',
    prompt: 'Summarize our strongest 3 oral submission hooks for Item 14 before Court No. 4 today, including exact precedent citations.',
    response:
      'For **Meridian Infra Developers Pvt. Ltd. v. Union of India (`SLP(C) 19482/2025`)**, lead with three crisp points:\n\n' +
      '1. **Jurisdictional Overreach under Section 37:** The Division Bench re-interpreted the NHAI escalation formula de novo instead of applying the narrow *patent illegality* threshold. Under *Ssangyong Engg. v. NHAI* (2019) 15 SCC 131, a plausible commercial interpretation of a contract by an arbitral tribunal cannot be substituted on appeal.\n\n' +
      '2. **Zero Prejudice on Bank Guarantee:** The conditional HDFC Bank Guarantee stands renewed through **31 Dec 2027** (compliance filed 15 Dec 2026), fully securing NHAI pending final disposal.\n\n' +
      '3. **Consistency with Award Findings:** Highlight paragraphs 62–78 of the Arbitral Award demonstrating contemporaneous engineer certification of index escalation inputs—not a post-facto claim.',
    citations: [
      { id: 'CIT-101', label: 'Ssangyong Engg. v. NHAI (2019) 15 SCC 131', sourceType: 'Case Law', reference: 'Paras 37–41' },
      { id: 'CIT-102', label: 'SLP_19482_2025_Five_Page_Note_Final.docx', sourceType: 'Matter Document', reference: 'Sections II–III', matterId: 'MAT-001' },
      { id: 'CIT-103', label: 'Sec. 34 & Sec. 37, Arbitration & Conciliation Act, 1996', sourceType: 'Statute', reference: 'Amended 2015/2019' },
    ],
    followUpPrompts: [
      'Anticipate SG Tushar Mehta’s likely counter-questions on Clause 70.3',
      'Condense these points into a 60-second opening statement',
      'Compare our bank guarantee note with the 22 Aug 2025 status quo order',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Today, 09:48 AM',
  },
  {
    id: 'AI-CONV-002',
    title: 'Kaveri Pharma — Natural Justice Rebuttal',
    matterId: 'MAT-002',
    prompt: 'Draft a quick oral counter if CDSCO argues that public health urgency justified bypassing personal hearing.',
    response:
      'Acknowledge the regulator’s statutory mandate under the Drugs & Cosmetics Rules, then pivot sharply to the **factual absence of emergency**:\n\n' +
      '- Rule 85(2) explicitly mandates a show-cause opportunity before cancelling or suspending a manufacturing license.\n' +
      '- Independent NABL stability testing reports (Rejoinder **Annexure R-4**) confirm 100% monograph conformity across all four contested batches.\n' +
      '- No adverse event report, recall advisory, or public safety alert was issued either before or during the 18 months following the interim stay granted on 7 April 2025.\n\n' +
      'Conclude by requesting confirmation of the stay while granting CDSCO liberty to conduct a fresh joint inspection with notice.',
    citations: [
      { id: 'CIT-201', label: 'Rejoinder_Affidavit_Kaveri_CDSCO_Notarised.pdf', sourceType: 'Matter Document', reference: 'Annexure R-4', matterId: 'MAT-002' },
      { id: 'CIT-202', label: 'Rule 85(2), Drugs & Cosmetics Rules, 1945', sourceType: 'Statute', reference: 'License suspension notice' },
      { id: 'CIT-203', label: 'Article 14 & Article 226, Constitution of India', sourceType: 'Statute', reference: 'Audi alteram partem' },
    ],
    followUpPrompts: [
      'Generate a checklist of facts to read out from Annexure R-4',
      'Draft a proposed operative order for Justice Rekha Palli',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Today, 09:20 AM',
  },
  {
    id: 'AI-CONV-003',
    title: 'NCLT Mumbai — Pre-Existing Dispute Defence Check',
    matterId: 'MAT-004',
    prompt: 'If Western Alloys raises a "pre-existing dispute" objection during today’s Sec. 7 IBC admission hearing, what is the settled reply?',
    response:
      'A **pre-existing dispute** objection is legally fatal only to operational creditor petitions under **Section 9 IBC**—it does **not** bar admission of a **financial creditor** petition under **Section 7 IBC**.\n\n' +
      'Cite *Innoventive Industries Ltd. v. ICICI Bank* (2018) 1 SCC 407: once the Adjudicating Authority is satisfied from the authenticated **NeSL Record of Default** that a financial debt exceeding ₹1 crore is due and unpaid (and within limitation), Section 7(5)(a) renders admission mandatory.\n\n' +
      'If limitation is raised instead, point directly to **Note 14(b) of the FY 2024-25 audited balance sheet**, which constitutes an acknowledgment of debt under Section 18 of the Limitation Act (*ARC v. Bishal Jaiswal*, 2021).',
    citations: [
      { id: 'CIT-301', label: 'Innoventive Industries v. ICICI Bank (2018) 1 SCC 407', sourceType: 'Case Law', reference: 'Paras 27–30' },
      { id: 'CIT-302', label: 'ARC v. Bishal Jaiswal (2021) 6 SCC 366', sourceType: 'Case Law', reference: 'Balance sheet acknowledgment' },
      { id: 'CIT-303', label: 'NCLT_Form1_Sec7_IBC_Western_Alloys.pdf', sourceType: 'Matter Document', reference: 'Part IV & NeSL Form C', matterId: 'MAT-004' },
    ],
    followUpPrompts: [
      'Summarize the exact default calculation table for ₹34.8 Cr',
      'List all statutory requirements under Sec. 7(3) IBC',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Today, 08:42 AM',
  },
  {
    id: 'AI-CONV-004',
    title: 'Sahyadri Commercial Suit — Conflict & Order XIII-A Strategy',
    matterId: 'MAT-006',
    prompt: 'Explain how to structure partial summary judgment u/o XIII-A CPC for the 42 admitted invoices.',
    response:
      'Because 42 out of 48 supply invoices stand **unambiguously admitted** in the joint admission/denial schedule (valued at **₹4.1 Cr** out of ₹6.2 Cr), file a focused application under **Order XIII-A Rule 3(a) CPC** seeking partial summary judgment severed from the 6 quality-disputed invoices.\n\n' +
      'Pair the application with your **proposed issues matrix** due on 28 Dec 2026 so the Court can confine trial evidence solely to the ₹2.1 Cr quality-deduction counterclaim.\n\n' +
      '**Operational note:** Ensure the pending conflict-check waiver memo for the 2024 Northstar subsidiary inquiry is signed off by Adv. Vikramaditya Deshmukh before filing.',
    citations: [
      { id: 'CIT-401', label: 'Order XIII-A, CPC (Commercial Courts Act, 2015)', sourceType: 'Statute', reference: 'Summary Judgment' },
      { id: 'CIT-402', label: 'CS_COMM_318_Written_Statement_Northstar.pdf', sourceType: 'Matter Document', reference: 'Admission/Denial chart', matterId: 'MAT-006' },
    ],
    followUpPrompts: [
      'Draft 5 crisp proposed issues covering the 6 disputed invoices',
      'Prepare a partner conflict waiver memo template',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Yesterday, 06:15 PM',
  },
  {
    id: 'AI-CONV-005',
    title: 'Rohan Chatterjee — BNSS Quashing vs. Bail Posture',
    matterId: 'MAT-011',
    prompt: 'Outline the distinction between our Sec. 528 BNSS quashing petition and the contingency Sec. 483 BNSS bail draft.',
    response:
      '**1. Primary Track — Section 528 BNSS (Quashing):** Corresponding to erstwhile Sec. 482 CrPC, seeks termination of the FIR itself on the ground that disputed SLA milestones disclose a purely civil contractual breach without fraudulent inception (*dishonest inducement* absent at contract execution).\n\n' +
      '**2. Contingency Track — Section 483 BNSS (Bail Protection):** Kept ready on file only if the Orissa High Court declines to extend the *no-coercive-steps* order after reviewing the EOW case diary on 30 Dec 2026. Emphasize clean antecedents, cooperation with investigation notices, and documentary nature of evidence already seized.',
    citations: [
      { id: 'CIT-501', label: 'Sec. 528 & Sec. 483, BNSS 2023', sourceType: 'Statute', reference: 'Inherent powers & bail' },
      { id: 'CIT-502', label: 'Orissa_HC_BNSS_483_Contingency_Bail_Draft.docx', sourceType: 'Matter Document', reference: 'Draft v1.4', matterId: 'MAT-011' },
    ],
    followUpPrompts: [
      'List key facts proving absence of dishonest inception',
      'Draft a concise synopsis for the 30 Dec hearing',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Yesterday, 04:05 PM',
  },
  {
    id: 'AI-CONV-006',
    title: 'Deccan Grid — Section 11(6) Panel Selection',
    matterId: 'MAT-003',
    prompt: 'Verify whether our Sixth Schedule disclosures satisfy Section 12(1) impartiality mandates for Bombay HC.',
    response:
      'All three neutral nominees proposed for **ARB.P. 189/2025** have furnished signed **Sixth Schedule disclosures** confirming zero past engagement with either Deccan Grid Energy LLP or Konkan Power Transmission Co. within the preceding three years (no Fifth or Seventh Schedule conflicts triggered).\n\n' +
      'Under *In Re: Interplay* (2024) 6 SCC 1, Justice Chagla’s inquiry at today’s disposal hearing is limited to the prima facie existence of Clause 14.3. Request appointment from the agreed panel with Mumbai seat and 12-month timeline under Section 29A.',
    citations: [
      { id: 'CIT-601', label: 'Arbitrator_Sixth_Schedule_Disclosures.pdf', sourceType: 'Matter Document', reference: 'All 3 nominees', matterId: 'MAT-003' },
      { id: 'CIT-602', label: 'In Re: Interplay (2024) 6 SCC 1', sourceType: 'Case Law', reference: '7-Judge Bench' },
    ],
    followUpPrompts: [
      'Draft the operative appointment minutes for consent order',
    ],
    modelNote: 'Grounded in synthetic demo matter context · Always verify citations prior to court submission.',
    timestamp: 'Yesterday, 02:30 PM',
  },
];

export const DRAFTING_TEMPLATES: DraftingTemplate[] = [
  {
    id: 'TPL-001',
    title: 'Vakalatnama (High Court / Supreme Court Format)',
    shortTitle: 'Vakalatnama',
    category: 'Authorization',
    statuteRef: 'Order IV CPC & High Court Rules',
    estimatedTime: '2 min',
    description: 'Ready-to-execute counsel authorization with welfare stamp placeholders, appearance rights, and chamber contact block.',
    defaultMatterId: 'MAT-002',
    requiredFields: ['Court Name', 'Case / Diary No.', 'Client / AR Name', 'Advocate(s) on Record', 'Date of Execution'],
    sampleDraft: `BEFORE THE HON'BLE HIGH COURT OF DELHI AT NEW DELHI
(Extraordinary Civil Writ Jurisdiction)

W.P.(C) No. 4821 of 2025

IN THE MATTER OF:
Kaveri Pharmaceuticals Ltd.                           ... Petitioner
        VERSUS
Central Drugs Standard Control Organisation & Anr.    ... Respondents

VAKALATNAMA

KNOW ALL to whom these presents shall come that I, Dr. Arvind Krishnan, General Counsel and Authorised Representative of Kaveri Pharmaceuticals Ltd. (vide Board Resolution dated 14 March 2025), the Petitioner abovenamed, do hereby appoint:

Adv. Vikramaditya Deshmukh (Enrl. No. D/482/2006)
Adv. Raghavendra Kulkarni (Enrl. No. D/2917/2015)
Deshmukh Chambers, Chamber 214, Block III, Delhi High Court, New Delhi – 110003

(hereinafter called the Advocate(s)) to be our Advocate(s) in the above-noted matter and authorise them to appear, act, plead, sign pleadings, file applications, withdraw monies deposited, compromise or refer to mediation, and do all acts necessary for the effectual prosecution of the proceedings.

I agree to ratify and confirm all acts done by the said Advocate(s) in pursuance of this authority.

IN WITNESS WHEREOF I have hereunto set my hand on this 26th day of December, 2026 at New Delhi.

[Client / Authorised Signatory]           [Accepted — Adv. Vikramaditya Deshmukh]
Welfare Stamp Affixed: Rs. 25/-           Email: v.deshmukh@deshmukhchambers.in`,
  },
  {
    id: 'TPL-002',
    title: 'Statutory Legal Notice u/s 138 NI Act',
    shortTitle: 'Sec. 138 NI Notice',
    category: 'Notice',
    statuteRef: 'Sec. 138(b), Negotiable Instruments Act, 1881',
    estimatedTime: '4 min',
    description: '15-day statutory demand notice for dishonoured cheques citing return memo date, invoice liability, and prosecution warning.',
    defaultMatterId: 'MAT-013',
    requiredFields: ['Payee Name', 'Drawer / Accused Entity', 'Cheque Numbers & Amount', 'Bank Return Memo Date', 'Dispatch Mode'],
    sampleDraft: `BY SPEED POST / REGISTERED A.D. & WHATSAPP EMAIL
Date: 26 December 2026

TO:
Apex Diagnostics LLP (Through its Designated Partners)
Plot 18, Sector 44, Gurugram – 122003

SUBJECT: STATUTORY DEMAND NOTICE UNDER SECTION 138(b) OF THE NEGOTIABLE INSTRUMENTS ACT, 1881

Dear Sirs/Madams,

Under instructions from and on behalf of our client, Ms. Sunita Agarwal, resident of New Delhi ("Our Client"), we serve upon you this statutory demand notice:

1. In partial discharge of legally enforceable liability towards equipment lease arrears, you issued two cheques drawn on HDFC Bank Ltd. totaling Rs. 42,50,000/- (Rupees Forty-Two Lakh Fifty Thousand Only).
2. Upon presentation by Our Client, the said cheques were returned dishonoured with the bank memo remark "Funds Insufficient", received on 12 December 2026.
3. By this notice, you are hereby called upon to pay the total dishonoured sum of Rs. 42,50,000/- within 15 (fifteen) days from receipt hereof.
4. Failing compliance within the statutory period, Our Client shall be constrained to institute criminal complaint proceedings under Section 138 read with Section 141 of the Negotiable Instruments Act, 1881 before the competent Court at Saket, New Delhi, at your sole risk and cost.

A copy of this notice is retained in our chambers for record and legal production.

Sd/-
Adv. Ananya Sengupta (WB/1640/2019)
Deshmukh Chambers, New Delhi`,
  },
  {
    id: 'TPL-003',
    title: 'Commercial Written Statement Outline',
    shortTitle: 'Written Statement',
    category: 'Pleading',
    statuteRef: 'Order VIII Rule 1 CPC (Commercial Courts Act, 2015)',
    estimatedTime: '6 min',
    description: 'Structured commercial defence format with preliminary objections, para-wise traversal, verification, and Statement of Truth.',
    defaultMatterId: 'MAT-006',
    requiredFields: ['Court & Suit No.', 'Plaintiff / Defendant', 'Limitation / Set-off Grounds', 'List of Relied Documents'],
    sampleDraft: `IN THE HIGH COURT OF DELHI AT NEW DELHI
(Ordinary Original Commercial Jurisdiction)

CS(COMM) No. 318 of 2025

Sahyadri Textiles Ltd.                                ... Plaintiff
        VERSUS
Northstar Apparel Exports Pvt. Ltd.                   ... Defendant

WRITTEN STATEMENT ON BEHALF OF THE DEFENDANT

I. PRELIMINARY OBJECTIONS
1. The Plaintiff has suppressed contemporaneous inspection memos documenting quality defects across six disputed consignments aggregating Rs. 2.10 Crore.
2. Pre-institution mediation under Section 12A of the Commercial Courts Act, 2015 was concluded without full ledger reconciliation of credit notes issued between August and October 2024.

II. PARAWISE REPLY ON MERITS
- Paras 1–3: Matters of record relating to corporate incorporation and historical supply terms.
- Paras 4–6: Denied to the extent of disputed invoices bearing Nos. ST-24-881 through ST-24-886; specific debit notes are annexed as Document D-1 to D-6.

III. PRAYER
Dismiss the suit with compensatory costs insofar as the disputed quality-deducted claim is concerned.

[Verification & Statement of Truth under Order VI Rule 15A CPC appended separately]`,
  },
  {
    id: 'TPL-004',
    title: 'Bail Application u/s 483 BNSS, 2023',
    shortTitle: 'Bail u/s 483 BNSS',
    category: 'Bail',
    statuteRef: 'Sec. 483, Bharatiya Nagarik Suraksha Sanhita, 2023',
    estimatedTime: '5 min',
    description: 'Regular/contingency bail pleading incorporating statutory triple-test grounds, clean antecedents, and civil-dispute framing.',
    defaultMatterId: 'MAT-011',
    requiredFields: ['Court / High Court', 'FIR No. & Police Station', 'Sections Invoked (BNS)', 'Custody / Notice Status'],
    sampleDraft: `BEFORE THE HON'BLE HIGH COURT OF ORISSA AT CUTTACK

BLAPL / CRL.M.C. No. 1428 of 2025

Rohan Chatterjee                                      ... Petitioner
        VERSUS
State of Odisha (EOW Bhubaneswar)                     ... Opposite Party

APPLICATION UNDER SECTION 483 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023

MOST RESPECTFULLY SHOWETH:

1. The Petitioner is a law-abiding software entrepreneur with no criminal antecedents, presently arrayed in connection with a commercial SLA licensing dispute converted into criminal allegations.
2. All documentary records and electronic communication trails are already in custody of the Investigating Officer; custodial interrogation is wholly unnecessary.
3. Triple Test Compliance:
   (a) Not a flight risk — deep roots in Bhubaneswar and New Delhi with active business operations;
   (b) Zero likelihood of tampering — prosecution case rests purely on written contracts and bank trails;
   (c) Undertakes to appear before the Trial Court and Investigating Agency as and when directed.

PRAYER:
Enlarge the Petitioner on bail on such terms and conditions as this Hon'ble Court deems fit and proper.

Drawn & Filed by: Adv. Ananya Sengupta
Chamber Copy | Demo Draft — Verify FIR particulars before filing`,
  },
  {
    id: 'TPL-005',
    title: 'Synopsis & List of Dates',
    shortTitle: 'Synopsis & Dates',
    category: 'Briefing',
    statuteRef: 'SCI / High Court Filing Practice Directions',
    estimatedTime: '3 min',
    description: 'Chronological bench-ready synopsis paired with tabular List of Dates & Events for writ, SLP, and commercial appeals.',
    defaultMatterId: 'MAT-001',
    requiredFields: ['Matter Title', 'Impugned Order Date', 'Key Questions of Law', 'Chronological Events'],
    sampleDraft: `SYNOPSIS & LIST OF DATES — SLP(C) No. 19482 of 2025

SYNOPSIS
The Petitioner challenges the Division Bench judgment reversing a reasoned arbitral award on price escalation formulas under an NHAI highway EPC contract. The impugned judgment re-appreciates contractual clauses contrary to Section 37 limits settled in Ssangyong Engg. v. NHAI (2019) 15 SCC 131.

QUESTIONS OF LAW
A. Whether a Section 37 Appellate Court may substitute its own reading of an escalation formula when the Arbitral Tribunal adopted a commercially plausible view?
B. Whether continuous bank guarantee security warrants preservation of status quo pending final hearing?

LIST OF DATES
- 14 Jul 2025 : SLP(C) 19482/2025 instituted before Supreme Court of India.
- 22 Aug 2025 : Notice issued; status quo granted on bank guarantee encashment.
- 11 Dec 2026 : Matter directed to be listed with 5-page written submissions.
- 15 Dec 2026 : Renewed HDFC Bank Guarantee (valid till Dec 2027) lodged.
- 26 Dec 2026 : Listed as Item No. 14 before Court No. 4 for Final Arguments.`,
  },
  {
    id: 'TPL-006',
    title: 'Notice Invoking Arbitration u/s 21',
    shortTitle: 'Sec. 21 Arb. Notice',
    category: 'Arbitration',
    statuteRef: 'Sec. 21, Arbitration & Conciliation Act, 1996',
    estimatedTime: '4 min',
    description: 'Formal commencement notice nominating a neutral sole arbitrator under the agreement’s dispute resolution clause.',
    defaultMatterId: 'MAT-003',
    requiredFields: ['Agreement Date & Clause', 'Summary of Claims (INR)', 'Proposed Seat & Language', 'Nominee Panel'],
    sampleDraft: `BY EMAIL & SPEED POST
Date: 26 December 2026

TO:
Konkan Power Transmission Co. Ltd.
Registered Office: Ballard Estate, Mumbai – 400001

SUBJECT: NOTICE INVOKING ARBITRATION UNDER SECTION 21 OF THE ARBITRATION AND CONCILIATION ACT, 1996 (CLAUSE 14.3, SOLAR EPC AGREEMENT)

Dear Sirs,

We write on behalf of Deccan Grid Energy LLP ("Claimant"). Disputes have arisen concerning unpaid generation milestone invoices and wrongful liquidated damages deductions aggregating Rs. 19.40 Crore under the Solar EPC Agreement.

In terms of Clause 14.3 of the Agreement, the Claimant hereby invokes arbitration under Section 21 of the Arbitration and Conciliation Act, 1996. The seat of arbitration shall be Mumbai and proceedings shall be conducted in English.

We propose appointment of a retired Judge of the High Court of Judicature at Bombay as Sole Arbitrator (Sixth Schedule disclosures enclosed for three neutral nominees). Kindly confirm concurrence within 30 days of receipt hereof, failing which our client shall move the Hon'ble High Court under Section 11(6) of the Act.

Sd/-
Adv. Meenakshi Nair (MH/1184/2011)
Partner, Deshmukh Chambers, Mumbai`,
  },
];
