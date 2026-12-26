# Legixo Legal Terminology & Domain Data Spec

> Reference specification for UI labels, court hierarchies, eCourts identifiers, statutory references, AI drafting templates, and copy discipline across `legixo-redesign/`. Aligned with Indian litigation practice (`ecourts.gov.in`, `sci.gov.in`, `nclt.gov.in`, `drt.gov.in`, e-Jagriti/NCDRC) and product language benchmarks from `clawlaw.in`.

---

## 1. Indian Legal Glossary (Generic Label → Legixo Label)

| Generic / Legacy UI Label | Refined Legixo Label | Domain Note |
|---|---|---|
| Cases / Projects | **Matters** (nav: **My Case → Litigations**) | Consistent across chambers & law firms |
| Case ID / Ticket # | **CNR** / **Reg. No.** | 16-char eCourts CNR + human-readable registration number |
| Court Date | **Next Date of Hearing (NDH)** | Standard eCourts / cause-list phrasing |
| Judge / Owner | **Coram / Bench** | Use `Hon'ble Mr. Justice …`, `Hon'ble Ms. Justice …`, or Division Bench pairing |
| Room / Venue | **Court Hall** (`Court Hall 4`, `Court No. 12`) | Matches SC/HC/NCLT display boards |
| Queue Position / Order # | **Item No.** | Always rendered in `JetBrains Mono` with `tabular-nums` |
| Daily Schedule | **Daily Cause List** / **Supplementary List** | Primary pre-published list vs. urgent/add-on list |
| Upcoming Soon Alert | **Yellow Alert** | Triggered when board serial is within **3 items** (or ~25 min) of counsel's matter |
| Delayed / Skipped | **Pass Over** | Matter pushed down the day's board due to counsel unavailability |
| Court Closed (dead empty state) | **Bench Rising / Adjourned for the Day** | Always pair with Next Sitting preview |
| Notes / Bullet Points | **Case Points** | Structured bank of `Factual`, `Argument`, `Precedent`, and `Relief Sought` points |
| Files / Attachments | **Document Vault** (`My Drive`, `Cases`, `Firm`, `Miscellaneous`, `Shared`, `Trash`) | Keep exact 6-tab structure from Legixo |
| Power of Attorney | **Vakalatnama** | Advocate authorization document filed before court |
| Response / Defense Filing | **Written Statement** | Defendant's pleading u/O VIII CPC (30 days, extendable to 90 days) |
| Plaintiff Reply | **Rejoinder** | Petitioner's / plaintiff's reply to the Written Statement or Counter-Affidavit |
| Summary Sheet | **Synopsis & List of Dates** | Mandatory chronological brief accompanying writs, SLPs, and appeals |
| AI Assistant / Chatbot | **Ask AI** | Matter-aware slide-over; grounded in matter context & statutory citations |
| Auto-Writer | **AI Drafting** | Template-driven pleading & notice studio |
| Live Status Toggle | **eCourts Sync** | Shows `Synced`, `Syncing`, or `Demo Mode` — never fabricate live connections |
| Organization Statistics | **Chambers Overview** | Actionable morning briefing rather than static stat dumps |
| Customers / Contacts | **Clients & Entities** | Distinguish `Corporate / Enterprise` vs `Individual Retainer` |
| Portal Users | **Client Portal Access** (`Active`, `Invited`, `Disabled`) | Clear access state pills |
| Hearing Meeting | **Hearing Workspace** | Readiness score (0–100), counsel assignments, prep checklist |

> **Statutory Currency Note:** Criminal matters instituted on or after **1 July 2024** must cite **BNS 2023** and **BNSS 2023** (not legacy IPC/CrPC), optionally adding `(earlier s. X IPC/CrPC)` only inside drafting notes or precedent commentary when linking pre-2024 judgments.

---

## 2. Indian Court & Tribunal Directory (with Establishments)

Use these exact canonical names, bench codes, and establishment structures across `src/data/matters.ts`, `causeList.ts`, and `displayBoard.ts`.

| Tier | Forum / Court Name | Short Code | Establishments / Benches | Typical Coram Format |
|---|---|---|---|---|
| **Apex** | Supreme Court of India | `SCI` | New Delhi (Principal Seat — Tilak Marg) | Division Bench (2J) / 3-Judge Bench / Constitution Bench |
| **High Court** | Delhi High Court | `DLHC` | New Delhi (Sher Shah Road) — Original & Appellate Side | Single Judge / DB-I to DB-IV |
| **High Court** | Bombay High Court | `MHHC` | Mumbai (Principal Seat — Fort), Nagpur, Aurangabad | Single Judge / Division Bench |
| **High Court** | Rajasthan High Court | `RJHC` | Jaipur Bench, Jodhpur (Principal Seat) | Single Judge / Division Bench |
| **High Court** | Allahabad High Court | `UPHC` | Prayagraj (Principal Seat), Lucknow Bench | Single Judge / Division Bench |
| **High Court** | Jharkhand High Court | `JHHC` | Ranchi (Dhurwa) | Single Judge / Division Bench |
| **High Court** | Orissa High Court | `ODHC` | Cuttack | Single Judge / Division Bench |
| **District** | Patiala House Courts (New Delhi) | `DLND` | Commercial Court, District & Sessions Judge, CMM | `Ld. District Judge (Commercial)` / `Ld. ASJ` / `Ld. JMFC` |
| **District** | Saket Courts Complex (South Delhi) | `DLST` | Civil Judge, ASJ, MM (NI Act) Digital Court | `Ld. Civil Judge` / `Ld. MM (NI Act)` |
| **District** | City Civil & Sessions Court, Mumbai | `MHCC` | Fort (Principal), Dindoshi | `Ld. Judge, City Civil Court` |
| **Tribunal** | NCLT — National Company Law Tribunal | `NCLT` | `PB` (Principal Bench, New Delhi), `ND` (New Delhi), `MB` (Mumbai), `KB` (Kolkata), `CH` (Chennai), `AHM` (Ahmedabad) | Hon'ble Judicial Member + Hon'ble Technical Member |
| **Tribunal** | DRT — Debts Recovery Tribunal | `DRT` | DRT-I Delhi, DRT-II Delhi, DRT-III Delhi, DRT-I Mumbai | Hon'ble Presiding Officer |
| **Tribunal** | NCDRC — National Consumer Disputes Redressal Commission | `NCDRC` | New Delhi (Upbhokta Nyay Bhawan, INA — e-Jagriti) | Hon'ble Presiding Member / Division Bench |

---

## 3. CNR & Filing / Registration Number Templates

### 3.1 16-Character eCourts CNR Format

Display in UI with optional hyphenation for scannability (`DLHC01-014829-2025`), copy to clipboard as raw 16 alphanumeric characters (`DLHC010148292025`). Always render in `JetBrains Mono` with `tabular-nums`.

```
[STATE/HC 4 chars][EST 2 digits][SERIAL 6 digits][YEAR 4 digits]   = 16 chars total
```

| Forum | Raw 16-Char Template | Display Format | Example (Synthetic Demo) |
|---|---|---|---|
| Supreme Court of India | `SCIN01` + `NNNNNN` + `YYYY` | `SCIN01-NNNNNN-YYYY` | `SCIN01-004192-2025` |
| Delhi High Court | `DLHC01` + `NNNNNN` + `YYYY` | `DLHC01-NNNNNN-YYYY` | `DLHC01-014829-2025` |
| Bombay High Court (Mumbai) | `MHHC01` + `NNNNNN` + `YYYY` | `MHHC01-NNNNNN-YYYY` | `MHHC01-028410-2024` |
| Rajasthan HC (Jaipur Bench) | `RJHC02` + `NNNNNN` + `YYYY` | `RJHC02-NNNNNN-YYYY` | `RJHC02-009341-2025` |
| Allahabad HC (Prayagraj) | `UPHC01` + `NNNNNN` + `YYYY` | `UPHC01-NNNNNN-YYYY` | `UPHC01-031774-2024` |
| Jharkhand HC (Ranchi) | `JHHC01` + `NNNNNN` + `YYYY` | `JHHC01-NNNNNN-YYYY` | `JHHC01-005618-2025` |
| Orissa HC (Cuttack) | `ODHC01` + `NNNNNN` + `YYYY` | `ODHC01-NNNNNN-YYYY` | `ODHC01-011205-2024` |
| Patiala House (New Delhi) | `DLND01` + `NNNNNN` + `YYYY` | `DLND01-NNNNNN-YYYY` | `DLND01-007412-2025` |
| Saket Courts (South Delhi) | `DLST02` + `NNNNNN` + `YYYY` | `DLST02-NNNNNN-YYYY` | `DLST02-018304-2026` |

> *Note:* Tribunals (NCLT, DRT, NCDRC) do **not** natively issue eCourts District/HC CNRs; use their official portal **Filing / Diary Number** alongside the **Registration / Case Number** (e.g., `Diary No. 2709138/04112/2025`, `Filing No. e-Jagriti/2025/0918`). If a unified column requires a code, display the Tribunal Diary/Case Code in mono and label it `Diary No.` or `Filing No.`.

### 3.2 Case Registration & Filing Number Formats

| Matter Type | Court / Tribunal | Registration No. Template | Example |
|---|---|---|---|
| Writ Petition (Civil) | SC / HC | `W.P.(C) NNN/YYYY` | `W.P.(C) 4821/2025` |
| Writ Petition (Criminal) | SC / HC | `W.P.(Crl.) NNN/YYYY` | `W.P.(Crl.) 1142/2026` |
| Special Leave Petition (Civil) | SC | `SLP(C) NNN/YYYY` | `SLP(C) 19284/2025` |
| Special Leave Petition (Criminal) | SC | `SLP(Crl.) NNN/YYYY` | `SLP(Crl.) 7412/2026` |
| Criminal Appeal | SC / HC | `CRL.A. NNN/YYYY` | `CRL.A. 312/2024` |
| Bail Application | HC / Sessions | `BAIL APPLN. NNN/YYYY` | `BAIL APPLN. 2048/2026` |
| Arbitration Petition | HC | `ARB.P. NNN/YYYY` | `ARB.P. 189/2025` |
| OMP (Interim / Award Challenge) | HC | `O.M.P.(I)(COMM.) NNN/YYYY` | `O.M.P.(I)(COMM.) 274/2026` |
| Commercial Civil Suit | HC / District | `CS(COMM) NNN/YYYY` | `CS(COMM) 615/2025` |
| NI Act s. 138 Complaint | Magistrate | `Ct. Cases NNN/YYYY` | `Ct. Cases 14820/2025` |
| Insolvency Petition | NCLT | `CP(IB)/NNN/BENCH/YYYY` | `CP(IB)/642/MB/2025` |
| NCLT Interlocutory App | NCLT | `IA/NNN/BENCH/YYYY` | `IA/1184/MB/2026` |
| Oppression & Mismanagement | NCLT | `CP/NNN/BENCH/YYYY` | `CP/45/ND/2025` |
| Debt Recovery (Bank) | DRT | `OA/NNN/YYYY` | `OA/512/2025` |
| SARFAESI Challenge | DRT | `SA/NNN/YYYY` | `SA/89/2026` |
| Consumer Complaint | NCDRC | `CC/NNN/YYYY` | `CC/115/2026` |
| Consumer First Appeal | NCDRC | `FA/NNN/YYYY` | `FA/42/2025` |

### 3.3 Internal Legixo Entity Prefixes
- Matters: `MAT-001` … `MAT-018`
- Clients: `CLI-001` … `CLI-012`
- Advocates / Team: `ADV-001` … `ADV-006`
- Case Points: `CP-001` … `CP-016`
- Tasks: `TSK-001` … `TSK-020`
- Documents: `DOC-001` … `DOC-028`
- Hearings: `HRG-001` … `HRG-018`

---

## 4. Matter Lifecycle, Types, Display Board & Hearing Purposes

### 4.1 Matter Types (Corridor Tags)
`Writ` · `Civil` · `Criminal` · `Commercial` · `Insolvency` · `Arbitration` · `Consumer`

### 4.2 Matter Lifecycle Stages
1. `Filed / Defect Check` — Diary number issued; registry scrutiny pending
2. `Admission` — Initial listing for threshold notice / stay
3. `Notice Issued` — Summons / notice served to respondents
4. `Pleadings Complete` — Written Statement / Counter-Affidavit & Rejoinder on record
5. `Framing of Issues` — Court records contested issues for trial (civil/commercial)
6. `Evidence / Cross-Examination` — Witness affidavits & cross-examination underway
7. `Arguments` — Substantive oral arguments (final or interim)
8. `Part Heard` — Hearing commenced, continuing before same Coram
9. `Reserved for Orders` — Arguments concluded; judgment/order awaited
10. `Disposed` — Final decree/order passed (sub-tag: `Allowed`, `Dismissed`, `Settled`, `Withdrawn`)

### 4.3 Cause List Categories
- **Daily List** — Regular scheduled matters published the previous evening
- **Supplementary List** — Urgent filings, fresh mentioning, or carry-over matters added alongside the Daily List
- **Urgent Mentioning** — Out-of-turn mentioning request placed before the bench at 10:30 AM

### 4.4 Display Board Bench Statuses
- `In Session` — Bench actively calling items
- `Yellow Alert` — Counsel's matter is within **3 items** of the live board serial (amber indicator)
- `Passed Over` — Item temporarily skipped; expected to be recalled later in the day
- `Rising` — Bench rising for lunch break / end of day
- `Adjourned` — Hearing postponed; next date updated in case docket
- `Not Sitting` — Judge on leave or bench not constituted today

### 4.5 Hearing Purposes
`For Admission` · `Notice / Appearance` · `Completion of Pleadings` · `Filing of Written Statement` · `Framing of Issues` · `Admission / Denial of Documents` · `Cross-Examination` · `Interim Stay / Injunction` · `Arguments on Bail` · `Final Arguments` · `Part Heard` · `For Orders / Directions` · `Pronouncement of Judgment` · `Compliance Report` · `Mediation / Settlement`

---

## 5. High-Trust AI Drafting Template Catalog

Each template must expose clean structured inputs, exact Indian statutory grounding, required annexures, and a transparent disclaimer: *"Draft generated for review by an enrolled advocate. Verify facts, dates, and citations before filing."*

| # | Template Title | Governing Provision | Category | Required Inputs | Key Clauses / Sections |
|---|---|---|---|---|---|
| 1 | **Vakalatnama** | Order III Rule 4 CPC; Advocates Act 1961 | Court Filing | Court/Tribunal name, Case/Reg. No., Parties, Client name & address, Enrolled Advocate name(s) & Bar Council Enrollment No. | Engagement & appearance authority, power to file pleadings/withdraw/compromise (subject to instructions), signature & thumb impression block, Advocate acceptance stamp |
| 2 | **Legal Notice u/s 138 NI Act** | **Section 138** (r/w s. 141/142) Negotiable Instruments Act, 1881 | Recovery / Notice | Payee & Drawer details, Cheque No., Date, Amount (₹), Bank & Branch, Return Memo date & reason (*Insufficient Funds* / *Stop Payment*) | Transaction background, dishonour particulars, **15-day statutory demand notice** (issued within 30 days of memo), warning of criminal complaint u/s 138 NI Act, advocate signature |
| 3 | **Written Statement** | **Order VIII Rules 1–10** CPC, 1908 *(Commercial Courts Act timeline where applicable)* | Civil Pleading | Court, Suit No., Plaintiff/Defendant names, Plaint copy summary, Preliminary objections, Document list | Preliminary objections (limitation, jurisdiction, maintainability), **Para-wise reply** (specific denial / admission), Verification affidavit, Statement of Truth (for commercial suits) |
| 4 | **Bail Application u/s 483 BNSS** | **Section 483** BNSS, 2023 *(earlier s. 439 CrPC)*; relevant **BNS 2023** offences (e.g. s. 316, s. 318, s. 351) | Criminal Pleading | Court of Session / High Court, FIR No., Police Station, Sections invoked, Date of arrest & custody duration, Prior rejection order u/s 480 BNSS | Brief facts, grounds for regular bail (roots in society, documentary case, no flight risk, triple test), undertaking to cooperate & abide by conditions, prayer + custody affidavit |
| 5 | **Synopsis & List of Dates** | Supreme Court / High Court Filing Rules | Appellate / Writ Brief | Court, Case Type, Impugned Order details, Chronological events (`DD MMM YYYY`), Key issues of law | Crisp Synopsis (1–2 pages narrative + questions of law), chronological **List of Dates & Events** table referencing Annexures (`Annexure P-1`…), counsel signature |
| 6 | **Arbitration Notice u/s 21** | **Section 21** (r/w s. 11) Arbitration & Conciliation Act, 1996 | ADR / Commercial | Agreement title & date, Arbitration clause no., Seat & venue, Claimant/Respondent details, Claim summary & quantum (₹), Proposed Arbitrator | Reference to contract & arbitration clause, crystallised dispute & limitation preservation, formal **invocation of arbitration**, nominee arbitrator & 30-day response window |

### Statutory Quick-Map (for `Ask AI` & `Case Points`)
- **BNS s. 318** — Cheating *(earlier IPC s. 420)*
- **BNS s. 316** — Criminal Breach of Trust *(earlier IPC s. 406/409)*
- **BNS s. 351** — Criminal Intimidation *(earlier IPC s. 506)*
- **BNSS s. 173** — Registration of FIR *(earlier CrPC s. 154)*
- **BNSS s. 480** — Bail before Magistrate *(earlier CrPC s. 437)*
- **BNSS s. 482** — Anticipatory Bail *(earlier CrPC s. 438)*
- **BNSS s. 483** — Regular Bail by Sessions Court / High Court *(earlier CrPC s. 439)*
- **BNSS s. 528** — Inherent Powers of High Court / Quashing *(earlier CrPC s. 482)*
- **CPC O. VIII** — Written Statement & Set-off / Counter-claim
- **NI Act s. 138** — Dishonour of cheque (30-day notice window · 15-day payment period)
- **A&C Act s. 21** — Commencement of arbitral proceedings (stops limitation)
- **IBC s. 7 / s. 9** — Financial / Operational Creditor insolvency petition before NCLT

---

## 6. Case Points Taxonomy

- `Factual` — Admitted/disputed chronology facts, documentary exhibits, dates
- `Argument` — Core legal propositions, statutory interpretation, maintainability pleas
- `Precedent` — Verified Indian case citations (e.g., `SCC`, `SCC OnLine`, `AIR`, `SCR`, `DHC`) with proposition summary
- `Relief Sought` — Interim/final prayers, compensation quantum, injunctions, costs

Relevance / Strength Scale: `Decisive` · `Strong` · `Supporting` · `Watchpoint`

---

## 7. UI Copy & Voice Guidelines (`clawlaw.in` Caliber)

1. **Authoritative, compact, operational.** Write like a sharp senior litigation associate briefing a partner at 8:30 AM—no hype, no filler adjectives, no marketing fluff inside app chrome.
2. **Short scannable verbs & labels.**
   - Good: `Import via CNR` · `Listed Today` · `Yellow Alert · 2 items away` · `Download Cause List` · `Review Readiness` · `Copy CNR`
   - Avoid: `Effortlessly bring in your cases now!` · `Supercharged AI Magic Writer` · `Click here to view details`
3. **Standard Indian date & currency formats.**
   - Dates: `26 Dec 2026` (compact tables), `Saturday, 26 Dec 2026` (briefing headers), never `MM/DD/YYYY` or placeholder `1 Jan 5000`.
   - Currency: `₹4.25 Cr`, `₹18.40 L`, `₹2,50,000` (Indian lakh/crore grouping).
   - Phone / WhatsApp: `+91 98110 42318` (valid 10-digit synthetic patterns, never `9999999999`).
4. **Zero junk or test artifacts.**
   - Banned strings anywhere in seed data or UI: `test`, `testing`, `ABCD`, `sdkdfk`, `dsfgfg`, `dinesh2112`, `makaja`, `Legixo Limted`, `9999999999`, `1 Jan 5000`, `lorem ipsum`.
5. **High-trust AI & Demo transparency.**
   - Inside `Ask AI` and `AI Drafting`, always show source matter tags (`MAT-003 · W.P.(C) 4821/2025`), copy/citation controls, and a subtle line: *"AI assists your drafting and research — verify citations before filing."*
   - In **Settings** and near sync badges, label synthetic workspace records transparently as **Sample Demo Data** (no claims of live eCourts API feeds, real client logos, or fabricated firm testimonials).
6. **Zero jargon bloat / zero emojis.**
   - Replace emojis with crisp `lucide-react` icons.
   - Use Latin legal terms **only** where Indian lawyers actually use them daily (`Coram`, `Vakalatnama`, `Interlocutory`, `Ex-parte`, `Interim`, `Status quo`). Never decorate headings with gratuitous legalese.
7. **Actionable empty & closed states.**
   - Instead of `"Court is closed"`, show: `"Courtroom Display Board — Bench Not Sitting"` with next working day listing preview, cause-list publication time, and quick link to `Daily Cause List`.
