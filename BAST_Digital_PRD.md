# Product Requirements Document

## BAST Digital — Berita Acara Serah Terima Barang
*Web-based Letter Numbering & Handover Document Generator*

| | |
|---|---|
| **Document Type** | Product Requirements Document (PRD) — for AI-assisted development |
| **Product Name** | BAST Digital (working title) |
| **Owner / Requester** | Muhammad Fadli Farham — UPTD Puskesmas Rasanae Timur, Bima |
| **Target Stack** | Full-stack Next.js (App Router) |
| **Version** | 1.0 (Draft) |
| **Date** | 3 September 2026 |
| **Reference Asset** | BAST_Sample.docx (uploaded handover-letter template) |

---

## Table of Contents

1. [Overview](#1-overview)
2. [Scope](#2-scope)
3. [Users & Roles](#3-users--roles)
4. [Recommended Tech Stack](#4-recommended-tech-stack)
5. [Data Model](#5-data-model)
6. [Letter Numbering Logic (Core Business Rule)](#6-letter-numbering-logic-core-business-rule)
7. [Functional Requirements / User Flows](#7-functional-requirements--user-flows)
8. [Document (PDF) Generation](#8-document-pdf-generation)
9. [API Design](#9-api-design)
10. [UI / Screens](#10-ui--screens)
11. [Validation & Business Rules Summary](#11-validation--business-rules-summary)
12. [Non-Functional Requirements](#12-non-functional-requirements)
13. [Edge Cases](#13-edge-cases)
14. [Acceptance Criteria](#14-acceptance-criteria)
15. [Future Considerations (Out of Scope for v1)](#15-future-considerations-out-of-scope-for-v1)
- [Appendix A — Source Template Reference](#appendix-a--source-template-reference)

---

## 1. Overview

### 1.1 Purpose

This document specifies the requirements for a web application that digitizes the creation, numbering, and archiving of Berita Acara Serah Terima Barang (BAST) — official Indonesian government handover letters used at UPTD Puskesmas Rasanae Timur to formally transfer custody of medical equipment (Alkes) or medicine (Obat) to an employee. The document is written to be directly actionable by an AI coding assistant or development team building the system end-to-end on a full-stack Next.js codebase.

### 1.2 Background & Problem Statement

Today, BAST letters and their official letter numbers are produced manually. This creates two recurring problems the application must solve:

- **Numbering integrity** — official letter numbers must always be issued in a single, gapless, auditable sequence per year, even though staff sometimes need to register a letter with a backdated date (a date earlier than the most recently issued letter).
- **Document consistency** — the generated Word/PDF handover letter must exactly reproduce the approved institutional template (structure, static signatories, legal phrasing), populated only with the variable fields.

A sample of the current manual template (BAST_Sample.docx) was supplied and is used throughout this PRD as the source of truth for template fields (see Section 8 and the Appendix).

### 1.3 Goals

- Let staff register a BAST event either as (a) a full generated PDF handover document, or (b) a letter-number-only registration (no document), in under a minute.
- Guarantee every issued letter number is unique, correctly formatted, and chronologically consistent — including when a letter is registered with a backdated date.
- Produce a PDF that is visually and textually identical in structure to BAST_Sample.docx, auto-filled from form data.
- Give staff a searchable list of all issued letters, with one click to copy the number or open the generated file.

### 1.4 Success Metrics

| Metric | Target |
|---|---|
| Duplicate / malformed letter numbers issued | 0 |
| Time to create a full BAST document (form fill → PDF ready) | < 2 minutes |
| Backdated-entry numbering handled without manual correction | 100% of cases |
| Generated PDF matches approved template layout | Pixel/structure parity, verified per release |

---

## 2. Scope

### 2.1 In Scope

- Create BAST entry — two modes: "Generate PDF" and "Number Only".
- Automatic official letter-number generation, including the backdating/insertion algorithm (Section 6).
- PDF generation from the approved BAST template for the "Generate PDF" mode.
- Letter list/registry with search, filter, copy-number, and view/download-file actions.
- Master data management: Employees (Pihak Kedua, via Google Sheets), and institutional signatory settings (Pihak Pertama / Kepala Puskesmas).

### 2.2 Out of Scope (v1)

- Authentication / user accounts / roles — confirmed as a single-user internal tool for v1 (Section 3); no login screen.
- Digital / electronic signatures on the PDF (signatures remain manual wet-ink after printing, as in the current template).
- Multi-branch / multi-Puskesmas support — v1 is scoped to a single institution (UPTD Puskesmas Rasanae Timur).
- Public-facing access — the application is internal-staff only.
- Automatic renumbering / resequencing of already-issued letters.

These are captured again as candidate future work in Section 15.

---

## 3. Users & Roles

Confirmed with the stakeholder: v1 is a single-user, internal tool with no authentication or login. It is used by one staff member (the Aset/IT officer at UPTD Puskesmas Rasanae Timur) and is not exposed publicly. There is no role distinction in v1 — whoever has access to the app can create, view, and void letters, and manage Employees/Settings.

This does not remove the need for basic network-level protection (Section 12) — the app should still only be reachable on the institution's internal network or behind a simple access barrier, since it issues official letter numbers. Multi-user accounts and role-based permissions (e.g., Admin vs. Viewer) are deferred to future work (Section 15).

---

## 4. Recommended Tech Stack

The application is a full-stack Next.js app. Recommended concrete choices — an AI implementer should treat these as defaults, not hard requirements:

| Layer | Recommendation | Notes |
|---|---|---|
| Framework | Next.js 14+ (App Router) | Route Handlers / Server Actions for backend logic |
| Language | TypeScript | End-to-end type safety, especially for the numbering engine |
| Database | MySQL (8.0+, InnoDB storage engine) | Needed for transactional row-locking during number generation (Section 6.4); InnoDB supports SELECT ... FOR UPDATE and SERIALIZABLE isolation |
| ORM | Prisma | Migrations + type-safe queries |
| Auth | None in v1 (confirmed: single-user internal tool, Section 3) | Add Auth.js (NextAuth) with credentials or SSO if the tool is later opened to multiple staff |
| Document generation | docxtemplater (fills a copy of the approved .docx template) + LibreOffice headless (`soffice --convert-to pdf`) for DOCX→PDF conversion | Preserves exact template layout; alternative: Puppeteer + HTML/CSS template rendered to PDF if a template-free approach is preferred |
| File storage | Local/object storage (e.g., S3-compatible bucket) for generated PDFs | Store a permanent, immutable copy per issued letter |
| Employee directory | Google Sheets API via the `googleapis` npm package | Reads the employee roster (name, NIP, pangkat/golongan) live from a shared Google Sheet instead of a locally managed table — see Section 5.6 |
| UI components | Tailwind CSS + a component library (e.g., shadcn/ui) | Forms, tables, modals |
| Validation | Zod | Shared client/server schema validation |
| State/data fetching | React Server Components + Server Actions, or TanStack Query for client-side list interactions | |

---

## 5. Data Model

The following entities are the minimum needed. Field names are suggestions; types are illustrative Prisma-style types.

### 5.1 Employee Directory (Pihak Kedua — sourced from Google Sheets)

Employees are not stored in a local database table in v1. Instead, the roster lives in a shared Google Sheet that staff already maintain, and the app reads it live (with caching) via the Google Sheets API. This avoids duplicate data entry and lets staff keep managing the roster the way they already do.

| Sheet Column | Maps To | Notes |
|---|---|---|
| NIP (col A) | `nip` | Nomor Induk Pegawai — stored as text; leading zeros must be preserved (format the column as Plain Text in Sheets, or read as string) |
| Nama (col B) | `fullName` | e.g. "ABDULLAH, SKM" — already includes academic titles as free text |
| Pangkat/Golongan Ruang (col C) | `rankGroup` | e.g. "Pembina Tingkat I (IV/b)" |
| Jabatan (col D) | `position` | e.g. "Dokter Ahli Madya" — not currently required by the BAST template, kept for future use / display context |

Confirmed against the real spreadsheet ("Master Data"): the roster lives on the `master_pegawai` tab, structured as a native Google Sheets Table named `Table1`, with a header row (NIP, Nama, Pangkat/Golongan Ruang, Jabatan) starting at row 1 and data from row 2 onward. The same spreadsheet also has `izin_pegawai` and `source` tabs, which are unrelated to this app and must not be read. There is no explicit "Status/Aktif" column in the real sheet, so the v1 assumption of an `isActive` filter (previous draft) is dropped — the app should treat every row in `master_pegawai` as an active employee unless a status column is added later.

### 5.2 InstitutionSetting (fixed signatories)

Holds the two static signatories that appear on every letter, editable by an Admin instead of hard-coded, so the app survives personnel changes.

| Field | Type | Notes |
|---|---|---|
| id | UUID (PK) | Singleton row (or key/value settings table) |
| party1Name | String | Pihak Pertama — e.g. "Muhammad Fadli Farham, S.Tr.Kom." |
| party1Nip | String | e.g. "19980416 202506 1 003" |
| party1RankGroup | String | e.g. "Penata Muda / IIIa" |
| headOfPuskesmasName | String | Approver — e.g. "H. Abdullah, S.KM." |
| headOfPuskesmasNip | String | e.g. "19690704 198903 1 005" |

### 5.3 Letter (BAST record)

| Field | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| type | Enum: GENERATE_PDF \| NUMBER_ONLY | Which creation mode was used |
| documentDate | Date | The BAST date selected by the user (can be backdated) |
| letterNumber | String | Full formatted number, e.g. "400.7.5.5/3.a/PKM-04/II/ASET/2026" — see Section 6 |
| baseSequence | Integer | The numeric base used by the numbering algorithm (Section 6) |
| suffix | String (nullable) | "a", "b", … when the letter is an inserted/backdated entry |
| year | Integer | Denormalized year of documentDate, for fast per-year sequence queries |
| category | Enum: ALKES \| OBAT | Alat Kesehatan or Obat — single choice per letter (confirmed: one BAST is never both); drives the narrative sentence in the template |
| employeeName / employeeNip / employeeRankGroup | String | Pihak Kedua — snapshotted from the Google Sheets roster at creation time (Section 5.6), not a live FK, so past letters stay accurate even if the sheet row later changes |
| unit | String | The header/unit label shown at the top of the document (e.g. "POLI DEWASA") — free-text, entered by the user at creation time, not a fixed institution setting, since it varies per handover. Required for GENERATE_PDF, not applicable to NUMBER_ONLY. |
| pdfFileUrl | String (nullable) | Set only when type = GENERATE_PDF |
| status | Enum: ACTIVE \| VOID | Supports voiding a mistaken entry without breaking the sequence |
| createdBy | String (nullable) | No login/user accounts in v1 (Section 3) — kept as an optional free-text or device/session tag if lightweight attribution is wanted, otherwise omit entirely |
| createdAt / updatedAt | DateTime | |

### 5.4 LetterItem (product/asset lines)

One Letter has many LetterItems — the repeatable rows the user inputs (product name, year, quantity, unit, source of funds).

| Field | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| letterId | UUID (FK → Letter) | |
| lineNo | Integer | Display order, 1-based, matches the "No." column in the template |
| productName | String | "Nama Barang" |
| procurementYear | Integer | "Tahun Pengadaan" |
| quantity | Decimal / Integer | "Jumlah" |
| unit | String | "Satuan", e.g. unit, pcs, box, botol |
| fundingSource | String | "Sumber Dana", e.g. "DAK 2021", "BOK 2026" — feeds the narrative sentence |
| remarks | String (optional) | "Keterangan" column, left blank by default in the template |

### 5.5 Entity Relationship Summary

```
Google Sheets roster (external, read-only) ── selected at creation time, snapshotted onto Letter
InstitutionSetting (singleton) ── referenced by every Letter's rendered PDF
Letter (1) ──< (many) LetterItem
```

### 5.6 Google Sheets Integration Details

- Library: `googleapis` (Node.js client), using the Sheets API v4 (`spreadsheets.values.get`).
- Auth: a Google Cloud Service Account with a JSON key; the "Master Data" spreadsheet must be shared (Viewer access) with the service account's email address.
- Target range: the `master_pegawai` tab only, e.g. `master_pegawai!A2:D` (skipping the header row). The sheet also contains unrelated `izin_pegawai` and `source` tabs that this integration must not touch.
- The data lives inside a native Sheets "Table" object (`Table1`) with filter/sort controls on the header — this doesn't change the API call (`values.get` still reads by A1 range), but the header row and column order should be treated as stable since the columns are explicitly named (NIP, Nama, Pangkat/Golongan Ruang, Jabatan).
- Config (environment variables): `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_RANGE` (default `"master_pegawai!A2:D"`), `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`.
- NIP formatting: NIP values are long numeric strings that can lose leading digits if read/cast as numbers — always fetch and treat column A as text (`valueRenderOption: "FORMATTED_VALUE"` or explicit string parsing).
- Fetch flow: server-side only (never exposed to the client) — a Server Action or Route Handler calls the Sheets API, parses rows per the mapping in Section 5.1, and returns the roster for the Employee select dropdown.
- Caching: responses should be cached for a short window (e.g. 1–5 minutes, via Next.js fetch cache / revalidate, or an in-memory cache) to avoid hitting Sheets API quota on every page load; provide a manual "Refresh roster" action for staff who just edited the sheet.
- Resilience: if the Sheets API is unreachable, serve the last successfully cached roster (with a small "data may be outdated" note) rather than blocking letter creation entirely; if there is no cache yet, show a clear error and disable the Employee field until it recovers.
- No write-back: the app only reads the sheet in v1 — employee records are added/edited/removed directly in Google Sheets by staff, not through the app UI.

---

## 6. Letter Numbering Logic (Core Business Rule)

This is the most critical and highest-risk part of the system. It must be implemented as a single, well-tested, transactional service — not duplicated inline in UI code.

### 6.1 Number Format

```
400.7.5.5/{sequence}/PKM-04/{roman_month}/ASET/{year}
```

| Token | Meaning | Example |
|---|---|---|
| 400.7.5.5 | Fixed institutional classification prefix (constant) | 400.7.5.5 |
| {sequence} | The issued number for that year — either a plain integer, or "base.suffix" for a backdated insertion | 3 or 3.a |
| PKM-04 | Fixed unit code (constant) | PKM-04 |
| {roman_month} | Roman numeral of documentDate's month (I–XII) | II for February |
| {year} | documentDate's year, 4 digits | 2026 |

Full example: `400.7.5.5/3.a/PKM-04/II/ASET/2026`

### 6.2 Sequence Scope

- The base integer sequence resets to 1 at the start of each calendar year, scoped by `documentDate.year` — confirmed with the stakeholder.
- Both letter types ("Generate PDF" and "Number Only") share the same sequence — a Number Only entry still consumes/advances the official registry, since the number is the legally meaningful artifact.
- Voided letters (status = VOID) keep their assigned number permanently reserved — the number is never reused, to preserve auditability.

### 6.3 Two Numbering Rules

**Rule 1 — Forward creation (normal case)**

If the letter's documentDate is on or after the latest documentDate already issued in that year, it gets the next plain integer:

```
baseSequence = MAX(baseSequence) across all letters in that year, + 1
suffix = none
```

**Rule 2 — Backdated creation (insertion case)**

If the letter's documentDate is strictly earlier than the latest documentDate already issued in that year, the system must not renumber existing letters. Instead it inserts the new letter using an alphabetic suffix attached to the correct base number. Note the boundary case: a new letter dated the same as, or later than, the current latest issued date always falls under Rule 1 (plain increment) — same-day entries do not get a suffix just for sharing a date with the latest letter; suffixing is reserved for genuinely backdated insertions.

1. Look for any existing letter(s) whose documentDate exactly equals the new letter's date.
2. If found → the "base" is that existing letter's baseSequence (its plain integer, even if that letter itself carries a suffix).
3. If not found → find the nearest earlier documentDate that already has an issued letter (the closest preceding date in that year) and use that letter's baseSequence as the "base".
4. Count how many letters already carry a suffix under that same base. The new letter gets the next letter of the alphabet (a, b, c, …) after that count.
5. Final number = "{base}.{suffix}" — the base integer itself is never incremented by an insertion.

This mirrors the common Indonesian administrative practice of a "nomor sisipan" (insertion number): once a run of numbers has been issued, a document that needs to be dated earlier is filed under the closest earlier number with an .a / .b / .c suffix, rather than shifting every later number.

### 6.4 Pseudocode

```
function generateLetterNumber(documentDate):
  year = documentDate.year
  letters = getActiveLetters(year)  // ACTIVE status only, sorted by documentDate asc

  if letters is empty OR documentDate >= last(letters).documentDate:
    base = MAX(l.baseSequence for l in letters, default 0) + 1
    suffix = null
  else:
    sameDate = [l for l in letters if l.documentDate == documentDate]
    if sameDate is not empty:
      base = sameDate[0].baseSequence
    else:
      prior = the letter with the greatest documentDate that is < documentDate
      base = prior.baseSequence
    siblings = [l for l in letters if l.baseSequence == base and l.suffix != null]
    suffix = ALPHABET[ count(siblings) ]   // 0 -> 'a', 1 -> 'b', ...

  number = suffix ? "{base}.{suffix}" : "{base}"
  return "400.7.5.5/{number}/PKM-04/{toRoman(documentDate.month)}/ASET/{year}"
```

### 6.5 Worked Example

Assume the following letters already exist for 2026, created in this order:

| Step | documentDate | Result letterNumber | Why |
|---|---|---|---|
| 1 | 2026-01-05 | …/1/PKM-04/I/ASET/2026 | First letter of the year → base 1 |
| 2 | 2026-01-20 | …/2/PKM-04/I/ASET/2026 | Forward creation → base 2 |
| 3 | 2026-02-10 | …/3/PKM-04/II/ASET/2026 | Forward creation → base 3 |
| 4 | 2026-02-10 (new entry) | …/4/PKM-04/II/ASET/2026 | Same date as the current latest (#3) — since it's not strictly earlier, Rule 1 applies → forward creation, base 4 (no suffix) |
| 5 | 2026-01-15 (new entry) | …/1.a/PKM-04/I/ASET/2026 | Earlier than the latest (02-10) → Rule 2; no exact match; nearest preceding date is 01-05 (base 1) → first suffix on base 1 |
| 6 | 2026-01-16 (new entry) | …/1.b/PKM-04/I/ASET/2026 | Earlier than the latest → Rule 2; no exact match; nearest preceding date is now 01-15 (base 1, since 1.a's base is 1) → next suffix |
| 7 | 2026-03-01 (new entry) | …/5/PKM-04/III/ASET/2026 | Later than every existing date → Rule 1, forward creation, base 5 |

### 6.6 Concurrency & Data Integrity

- Number generation must run inside a single database transaction with a row lock (e.g., `SELECT ... FOR UPDATE` on InnoDB, on a per-year counter/lock row, or the SERIALIZABLE isolation level) so two staff creating letters at the same moment can never receive the same number.
- The formatted letterNumber should be computed and persisted at creation time (not derived on the fly at render time), so historical letters are never altered by later insertions.
- Add a unique database constraint on `(year, letterNumber)` as a last line of defense against race conditions.

### 6.7 Confirmed Decisions & Remaining Open Questions

Confirmed with the stakeholder:

- The sequence resets every calendar year (starts again from 1 each January), per the {year} token in the format.
- Category is a single choice per letter — one BAST is either Alkes or Obat, never both (Section 7.1).
- A new letter dated the same as, or later than, the current latest issued date always increments normally (Rule 1) — it is never treated as a backdated insertion just for sharing a date with the latest letter (Section 6.3).

Still open / recommended to confirm before or during implementation:

- If a backdated letter's date falls before the very first letter ever issued in that year, there is no "nearest preceding" letter — the recommended fallback is to treat it as a normal forward base number for that year (base = 1 shifts the rest via suffixing only if a base 1 already exists; otherwise it simply becomes base 1). This edge case should be confirmed and covered by tests.
- Cross-year backdating (creating a letter dated in a prior calendar year) is treated as its own independent sequence, scoped to that year, using the same rules.

---

## 7. Functional Requirements / User Flows

### 7.1 Create Letter

Entry point: a single "Create BAST" action. The first choice made determines the rest of the form.

**Step 1 — Choose type**

- Generate PDF — produces a full BAST handover document + letter number.
- Number Only — registers a letter number in the registry without producing a document.

**Step 2a — Generate PDF form fields**

- Date (documentDate) — date picker, allows past dates (backdating supported).
- Unit — the header/unit label printed at the top of the document, e.g. "POLI DEWASA" (see Section 8.1). Free-text input; no managed list in v1.
- Employee — searchable select populated from the cached Google Sheets roster (Pihak Kedua); selecting a row snapshots the name/NIP/rank onto the letter (Section 5.6).
- Category — Alkes or Obat (radio / segmented control); single choice — one BAST letter is always either Alkes or Obat, never both (confirmed with stakeholder).
- Products — a repeatable row group, add/remove rows, each with: product name, year of product, quantity, unit, source of funds.

On submit: the system (1) generates the letter number per Section 6, (2) renders the BAST PDF from the template with all fields populated, (3) stores the record and the file, (4) shows a success state with the number and a link to the PDF.

**Step 2b — Number Only form fields**

- Date (documentDate) — date picker, allows past dates.

On submit: the system generates and reserves the letter number per Section 6 and stores the record with no employee/category/products/file required.

**Validation rules for Create Letter**

- Date is required in both modes.
- Generate PDF mode requires: unit, employee, category, and at least one product line.
- Each product line requires product name, procurement year, quantity (> 0), and unit; source of funds is required if it drives the narrative sentence (Section 8.1).
- The system must show the computed letter number to the user for confirmation before final submission is safe to assume, or immediately after creation — final UX choice, but the number must never be user-editable.

### 7.2 Letter List / Registry

A table of all issued letters, most recent documentDate first by default, with filters.

| Column | Source |
|---|---|
| Letter Number | Letter.letterNumber |
| Date | Letter.documentDate |
| Type | Letter.type (Generate PDF / Number Only badge) |
| Unit | Letter.unit (blank for Number Only) |
| Employee | Letter.employeeName (blank for Number Only) |
| Category | Letter.category (blank for Number Only) |
| Status | Letter.status (Active / Void) |

- Search by letter number, employee name, or product name.
- Filter by year, category, type, and date range.
- Clicking a row opens a detail panel/modal with:
  - Copy Number — always available, copies the full formatted letter number to clipboard.
  - View / Download PDF — shown only when type = Generate PDF and a file exists; opens/downloads the stored PDF.
  - Full detail (employee, category, product lines) — shown only when type = Generate PDF.

### 7.3 Master Data Management

- Employees: no CRUD screens in v1 — the roster is managed directly in the shared Google Sheet by staff; the app only reads it (Section 5.6). Optionally surface a read-only roster view with a "Refresh" button.
- Institution Settings: single edit screen for the two fixed signatories (Section 5.2), so personnel changes don't require a code change.

---

## 8. Document (PDF) Generation

The generated document must reproduce BAST_Sample.docx exactly, with only the bracketed placeholders replaced. The table below maps every placeholder found in the sample to its data source.

### 8.1 Template Field Mapping

| Template Placeholder | Data Source | Notes |
|---|---|---|
| `<letter number>` | Letter.letterNumber | Full formatted number (Section 6.1) |
| "POLI DEWASA" header label | Letter.unit | User-entered at creation time (Section 7.1) — no longer a fixed institution setting, since it varies per letter |
| `<current-day>` | Derived from documentDate | Indonesian day name, e.g. "Senin" |
| `<current-date>` | Derived from documentDate | Day-of-month number, e.g. "10" |
| `<spelling-date>` | Derived from documentDate | Day-of-month spelled out in Indonesian words, e.g. "sepuluh" |
| `<current-month>` | Derived from documentDate | Indonesian month name, e.g. "Februari" |
| `<current-year>` | Derived from documentDate | 4-digit year, e.g. "2026" |
| `<spelling-year>` | Derived from documentDate | Year spelled out in Indonesian words (terbilang), e.g. "dua ribu dua puluh enam" |
| Pihak Pertama block (name / NIP / rank) | InstitutionSetting.party1* | Static institutional signer |
| `<based-on-selected-employee-name/nip/panggol>` | Employee (selected) | Pihak Kedua |
| Repeatable narrative clause ("Alat Kesehatan tahun anggaran … melalui …") | Letter.category + distinct (procurementYear, fundingSource) pairs across LetterItems | One clause per distinct year/funding-source combination; category word switches between "Alat Kesehatan" and "Obat" |
| Kepala Puskesmas block (name / NIP) | InstitutionSetting.headOfPuskesmas* | Fixed approver |
| Product table rows (No., Nama Barang, Tahun Pengadaan, Jumlah, Satuan, Keterangan) | LetterItem[] ordered by lineNo | One row per product line, auto-numbered |
| "LAMPIRAN" second page | Same data as page 1 | Mirrors the header and number; template already repeats this block |

### 8.2 Generation Approach

1. Store the approved BAST_Sample.docx as the canonical template asset in the repository/config.
2. Convert the template's bracketed tags into docxtemplater-style {placeholders} once, offline, as a one-time template preparation step.
3. At generation time: load the template, inject the mapped values (Section 8.1) with docxtemplater, producing a filled .docx in memory.
4. Convert the filled .docx to PDF server-side using LibreOffice headless (`soffice --headless --convert-to pdf`), or an equivalent DOCX→PDF service.
5. Persist the resulting PDF to file storage and save its URL on the Letter record; the intermediate .docx does not need to be retained unless useful for future edits.

Alternative approach: build the letter as an HTML/CSS document mirroring the template and render to PDF with Puppeteer. This gives more layout control but risks drifting from the approved template over time; the docxtemplater approach is recommended because it edits the actual approved file.

### 8.3 Indonesian Locale Requirements

- Day names (Minggu, Senin, Selasa, Rabu, Kamis, Jumat, Sabtu) and month names (Januari–Desember) in Bahasa Indonesia.
- A number-to-words (terbilang) utility for the day-of-month and the year, in Bahasa Indonesia — this is a well-known small algorithm and should be implemented/tested as an isolated utility function.
- Roman numeral conversion (1–12 → I–XII) for the month token in the letter number.

---

## 9. API Design

Illustrative REST-style endpoints (equally valid as Server Actions in the App Router).

| Method & Path | Purpose |
|---|---|
| POST /api/letters | Create a letter (both types); runs the numbering engine + PDF generation transactionally |
| GET /api/letters | List letters with search/filter/pagination |
| GET /api/letters/:id | Get letter detail |
| GET /api/letters/:id/pdf | Stream/redirect to the stored PDF (Generate PDF letters only) |
| PATCH /api/letters/:id/void | Mark a letter as VOID without freeing its number |
| GET /api/employees | Return the cached, active employee roster read from Google Sheets (Section 5.6), for the Employee select dropdown |
| POST /api/employees/refresh | Force-refresh the cached roster from Google Sheets on demand |
| GET /api/settings/institution | Get fixed signatory settings |
| PUT /api/settings/institution | Update fixed signatory settings |

---

## 10. UI / Screens

### 10.1 Letter List (home screen)

- Top bar: "Create BAST" primary button, search box, filters (year, type, category, date range).
- Table per Section 7.2; row click opens detail panel.

### 10.2 Create Letter — Step 1

- Two large selectable cards: "Generate PDF" and "Number Only", each with a one-line description.

### 10.3 Create Letter — Step 2 (Generate PDF)

- Date field, Employee searchable dropdown, Category toggle (Alkes/Obat).
- Dynamic product table with "Add Product" row and per-row delete.
- Sticky footer with "Create & Generate PDF" primary action.

### 10.4 Create Letter — Step 2 (Number Only)

- Single date field and a "Generate Number" primary action.

### 10.5 Letter Detail Panel

- Header shows the full letter number in a monospace/large font with a Copy icon button.
- For Generate PDF letters: embedded PDF preview or thumbnail, "Open" / "Download" buttons, and the product table.
- For Number Only letters: just the number, date, and a "Void" action.

### 10.6 Employees & Settings (admin area)

- Simple CRUD table for Employees.
- Single form for Institution Settings (Section 5.2).

---

## 11. Validation & Business Rules Summary

- The letter number is always system-generated; it is never a free-text field anywhere in the UI.
- A letter's documentDate cannot be edited after creation, because the number is derived from it — editing the date would invalidate the number. Corrections should be handled by voiding and recreating.
- Voided letters remain visible in the list (clearly marked) and keep their number permanently.
- Product quantity must be a positive number; year fields must be valid 4-digit years.
- Employee must be Active to be selectable in a new letter.

---

## 12. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Authentication | No login/user accounts in v1 (confirmed: single-user internal tool, Section 3). The app should still be restricted to the institution's internal network or a simple shared access barrier, since it issues official letter numbers; add proper auth if the tool is later opened to multiple staff (Section 15). |
| Auditability | Every Letter stores timestamps and, if lightweight attribution is added, createdBy; void actions are logged, not deleted. |
| Data integrity | Numbering runs in a DB transaction with row-level locking (Section 6.6); unique constraint on (year, letterNumber). |
| Performance | Letter list should paginate and remain responsive at several thousand letters/year. |
| Reliability | PDF generation failures must not leave a Letter record with a number but no recoverable file — retry or clear failure state should be surfaced to the user. |
| Backups | Generated PDFs and the database are backed up on the standard institutional schedule. |
| External dependency resilience | Google Sheets API quota/outages must not block core letter creation — serve cached roster data with a staleness indicator; the Service Account key must be stored as a server-side secret, never exposed to the client. |
| Accessibility/Locale | UI in Bahasa Indonesia; date/number locale formatting per Section 8.3. |

---

## 13. Edge Cases

- Two staff submit a Create Letter request for the same backdated date at nearly the same time → transaction locking must serialize them so they get sequential suffixes (…3.a then …3.b), never the same suffix.
- A backdated date falls before the first-ever letter of the year → see the fallback rule in Section 6.7.
- A letter is voided, then a new backdated letter is inserted near its date → voided letters should still be considered when computing "nearest preceding" / "exact date match", since their number was legally issued and must not be reused or skipped incorrectly. (Confirm with stakeholder; default assumption stated here.)
- Multiple distinct funding sources/years across product lines in one Generate PDF letter → the narrative clause must repeat once per distinct (year, source) pair (Section 8.1).
- An employee's row in the Google Sheet is edited, removed, or marked inactive after being used on past letters → unaffected, since the Letter snapshots the employee's name/NIP/rank at creation time (Section 5.3) rather than referencing the sheet live.
- The Google Sheet is temporarily unreachable (network issue, revoked sharing, quota exceeded) while a staff member is creating a Generate PDF letter → the Employee field should fall back to the last cached roster and clearly flag that it may be stale, rather than silently failing or blocking the whole form.

---

## 14. Acceptance Criteria

1. Given no letters exist yet for a year, creating a letter dated today produces base number 1 with no suffix.
2. Given letters already exist, creating a letter dated the same as, or after, the latest existing date produces the next plain integer (no suffix) — same-day entries increment normally as long as the date is not strictly earlier than the current latest.
3. Given a backdated date (strictly earlier than the latest existing date) that exactly matches an earlier, non-latest letter's date, the new letter produces "{base}.a"; a further one on that same date produces "{base}.b".
4. Given a backdated date with no exact match, the new letter's base equals the nearest earlier issued letter's base, with the next available suffix.
5. The roman-numeral month and year tokens in the generated number always match the letter's documentDate, not the creation timestamp.
6. A Generate PDF letter produces a downloadable PDF whose static text, signatory blocks, and layout match BAST_Sample.docx, with only the mapped fields (Section 8.1) populated.
7. A Number Only letter never produces or links to a PDF file.
8. The letter list shows Copy Number for every letter, and View/Download PDF only for Generate PDF letters with a file.
9. Two concurrent creation requests never result in two letters sharing the same formatted letterNumber.

---

## 15. Future Considerations (Out of Scope for v1)

- Role-based access control (separate Admin vs. Viewer).
- Digital signature / e-signature integration.
- Multi-unit / multi-Puskesmas support with per-unit prefixes.
- Export letter registry to Excel for reporting.
- Automated yearly archive/rollover reminders.
- Editable custom document templates beyond the single BAST template.

---

## Appendix A — Source Template Reference

Extracted structure of BAST_Sample.docx, used to derive Section 8.1:

- Header label: "POLI DEWASA"
- Title: "BERITA ACARA SERAH TERIMA BARANG"
- Number line: "Nomor: 400.7.5.5/\<letter number\>/PKM-04/\<current-month-with romawi\>/ASET/\<current-year\>"
- Opening line: "Pada Hari ini \<current-day\> Tanggal \<current-date\> (\<spelling-date\>) Bulan \<current-month\> Tahun \<current-year\> (\<spelling-year\>), kami yang bertanda tangan di bawah ini"
- Pihak Pertama block: Nama / NIP / Pangkat-Gol (static, from Institution Settings)
- Pihak Kedua block: Nama / NIP / Pangkat-Gol (from selected Employee)
- Narrative: "Dengan ini PIHAK PERTAMA menyerahkan [Alat Kesehatan/Obat] tahun anggaran \<year\> melalui \<funding source\> kepada PIHAK KEDUA…"
- Closing + signatures: PIHAK KEDUA / PIHAK PERTAMA signature blocks, and "Mengetahui, Kepala Puskesmas Rasanae Timur" approval block
- LAMPIRAN page: repeats title + number, followed by the product table (No. / Nama Barang / Tahun Pengadaan / Jumlah / Satuan / Keterangan)
