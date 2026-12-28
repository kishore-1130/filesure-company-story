# Filings Data Analysis

**Created:** 12/28/2026 20:13:19  
**Updated:** 12/28/2026 21:09:43  
**Exported:** 12/28/2026 21:15:36  
**Link:** [https://gemini.google.com/app/0cfef3b944acbc88](https://gemini.google.com/app/0cfef3b944acbc88)  

## User:

> 12/28/2026 20:13:19

- filings.json (application/json)

I'm doing a take-home project for FileSure (filesure.in). The goal is to build a single web page that turns this raw company filings JSON into a clear 1-minute story that a business owner, CA, or lawyer can understand easily.

Before we write any code, can you go through the attached filings.json carefully and tell me:
1. All the data issues, anomalies, duplicates, wrong units, date problems, or missing records you spot.
2. A clean financial summary table converted to one unit (let's use ₹ Lakhs).
3. How we should handle each issue transparently on the page without silently hiding or faking data.

## Gemini:

> 12/28/2026 20:13:19 · Neon

> **Thinking steps**
>
> **Evaluated financial record discrepancies**
>
> Examined the raw filing dataset to identify duplicate entries, inconsistent unit scales, date anomalies, and missing values required for accurate financial normalization into lakh rupees.
>
> **Identified filing anomalies and restatements**
>
> Detected duplicate record identifiers, chronological date inversions between loan registration and repayment, a revised financial statement for the 2021-22 period, and multiple missing annual returns across the operating timeline.

Here is a complete audit of `filings.json` for **Tarangini Packaging Private Limited**, followed by the normalized financial table and a transparent UI handling plan\[filings.json\].

---

### 1. Data Issues & Anomalies Spotted

There are **8 distinct data issues** across the 19 records:

* **Exact Duplicate with Inconsistent Date Format (`S1081`):** Two identical Accounts records exist for FY 2018-19 (revenue `214.7`, profit `18.2` lakhs). One uses `DD/MM/YYYY` (`29/10/2019`) and the other uses ISO `YYYY-MM-DD` (`2019-10-29`).
* **Suspected Unit Mismatch — 100× Drop (`S1239`, FY 2023-24):** Revenue is listed as `8.91` and profit as `0.77` with `"unit": "lakhs"`. Given the surrounding trajectory (₹638 L in 2022-23 and ₹1,124.6 L in 2024-25) and the consistent ~8.6% profit margin, this was almost certainly entered in **crores** (₹891.0 L revenue / ₹77.0 L profit) and mislabeled as `lakhs`.
* **Impossible / Inverted Loan Date (`S1190` vs `S1102`):** The ₹1.20 Cr Sample Bank loan is registered on `2020-01-20` (`S1102`), but its repayment (`S1190`) is dated `2019-06-30`—nearly 7 months *before* the loan was taken. Because `S1190` sits between `S1171` (Dec 2022) and `S1204` (Oct 2023), the year is likely a typo, though the true date cannot be assumed.
* **Missing Financial Year (`2020-21`):** There is no Accounts filing for FY 2020-21; records jump straight from FY 2019-20 (`S1129`) to FY 2021-22 (`S1166`).
* **Revised / Superseded Filing (`S1166` & `S1171`, FY 2021-22):** Not an error, but a restatement. `S1171` (filed Dec 15, 2022, marked `"note": "Revised"`) updates `S1166` (filed Oct 27, 2022), adjusting revenue up by ₹10.0 L (`402.9` → `412.9`) and profit down by ₹1.7 L (`31.5` → `29.8`).
* **Mixed Financial Units:** Accounts filings switch between `"rupees"` (2016-17), `"lakhs"` (most years), and `"crores"` (2022-23), while corporate actions (`capital_inr`, `raised_inr`, `amount_inr`) are all in raw INR.
* **Unsorted Chronology in Raw Array:** `S1129` (filed `2021-01-12`) appears *before* `S1130` and `S1131` (both filed `2020-12-02`), and `S1190` (`2019-06-30`) sits near the end of the array.
* **Missing Annual Returns:** Annual returns are only present for 3 of the 9 financial years (`2016-17`, `2017-18`, `2022-23`). Shareholders jump from `2` to `5` between 2017-18 and 2022-23, but the intermediate years are missing\[filings.json\].

---

### 2. Clean Financial Summary (Normalized to ₹ Lakhs)

| Financial Year | Filing ID | Original Unit | Revenue (₹ Lakhs) | Profit (₹ Lakhs) | Net Margin | Status / Notes |
| :--- | :--- | :--- | ---: | ---: | ---: | :--- |
| **2016-17** | `S1014` | rupees | 18.40 | -3.10 | -16.8% | Converted from INR |
| **2017-18** | `S1042` | lakhs | 96.40 | 4.10 | 4.3% | Clean |
| **2018-19** | `S1081` | lakhs | 214.70 | 18.20 | 8.5% | Deduplicated (2 entries merged) |
| **2019-20** | `S1129` | lakhs | 198.30 | -22.60 | -11.4% | Clean (filed Jan 2021) |
| **2020-21** | — | — | *Missing* | *Missing* | — | No Accounts filing in dataset |
| **2021-22** | `S1171` | lakhs | 412.90 | 29.80 | 7.2% | **Revised** (supersedes `S1166`: 402.90 / 31.50) |
| **2022-23** | `S1204` | crores | 638.00 | 54.00 | 8.5% | Converted from Crores (6.38 / 0.54) |
| **2023-24** | `S1239` | lakhs* | 8.91* | 0.77* | 8.6% | **Flagged:** Likely Crores (891.00 / 77.00 L) |
| **2024-25** | `S1266` | lakhs | 1,124.60 | 102.30 | 9.1% | Clean |\[filings.json\]

*(Non-P&L capital events normalized to ₹ Lakhs: Incorporation capital `₹1.00 L` in Jul 2016; Share allotment `₹45.00 L` for 15,000 shares in Feb 2019; Sample Bank loan `₹120.00 L` registered Jan 2020.)*\[filings.json\]

---

### 3. How to Handle Each Issue Transparently on the Page

The key principle for CAs, lawyers, and founders is **never silently mutate the source of truth**—normalize for readability, but surface every caveat right where the user looks.

* **Duplicate Filing (`S1081`):** Deduplicate automatically so 2018-19 isn't double-counted in charts or totals. Show a subtle badge (e.g., `Duplicate merged`) on the 2018-19 row and log it in a dedicated **"Data Quality & Flags"** drawer/section noting the `29/10/2019` vs `2019-10-29` format mismatch.
* **Suspected Unit Error (`S1239`, FY 2023-24):** Do **not** silently multiply by 100. Plot/display the *as-filed* value (`₹8.91 L`) with a prominent warning indicator, or break the trendline with a dotted/annotated marker: *"Filed as ₹8.91 L — likely ₹891 L (unit error)"*. Bonus UX: include a toggle (**"View as filed" vs. "Assume Crores for FY23-24"**) so the user can inspect the smooth trendline without you faking the default data.
* **Inverted Loan Repayment Date (`S1190`):** Keep the repayment event visible in the timeline, but flag it with a warning badge (*"Date conflict: precedes loan registration on Jan 20, 2020"*). Do not invent a corrected date, and avoid marking the loan as cleanly "Closed" without a caveat.
* **Missing FY 2020-21:** Keep `2020-21` on the chart X-axis and in the financial table as an explicit gap (`Not filed / Missing`) rather than connecting 2019-20 directly to 2021-22 with a solid line.
* **Revised Filing (`S1166` → `S1171`):** Use the revised numbers (`₹412.9 L` / `₹29.8 L`) as the primary figures for FY 2021-22, attach a `Revised` pill, and let users hover or expand to see the original `S1166` figures (`₹402.9 L` / `₹31.5 L`) and the delta.
* **Mixed Units:** Convert all figures to **₹ Lakhs** (with an optional Lakhs/Crores toggle) for apples-to-apples comparison, and show the original unit/value in a tooltip or expandable "Raw filing" view.
* **Missing Annual Returns & Chronology:** Sort the timeline strictly by parsed date (normalizing `DD/MM/YYYY` to ISO), and mention in the Data Quality summary that Annual Returns are only available for 3 of 9 years.

Ready to move to the architecture and design of the single-page app?

## User:

> 12/28/2026 20:16:36

Looks good. Now let's plan the architecture before jumping into code.

I want to build this with React + Vite + Tailwind CSS and Recharts, so it's clean and easy to deploy on Netlify. Keep the UI minimal and trustworthy, like a real fintech/compliance tool for CAs and founders—clean typography, good spacing, and works smoothly on both phone (375px) and laptop screens.

Can you show me:
1. A clean folder structure separating the data parsing/validation logic from the UI components.
2. The exact sections we should put on the page (1-minute summary, data quality audit panel, revenue/profit chart with a toggle for 2023-24 as reported vs likely crores, year-by-year timeline, and a section to test custom/empty/invalid/very long JSON inputs).

Don't write the full code yet, just give me the plan.

## Gemini:

> 12/28/2026 20:16:36 · Neon

> **Thinking steps**
>
> **Selected React and Tailwind**
>
> Established the core frontend framework and utility styling for the application using React with Vite and Tailwind CSS to ensure a clean, responsive layout suited for fintech compliance users.
>
> **Designed project folder structure**
>
> Organized a modular directory separating pure JavaScript data validation logic from interface elements, incorporating dedicated folders for filings data, anomaly detection, currency formatting, and edge-case testing presets.

### 1. Folder Structure

Keep all parsing, unit conversion, and anomaly detection in pure JavaScript modules inside `src/lib/`. UI components should only receive clean, pre-computed view models so the logic stays easy to test and resilient to bad inputs.

```text
filesure-company-story/
├── public/
├── src/
│   ├── data/
│   │   ├── defaultFilings.json      # Original Tarangini Packaging dataset
│   │   └── testPresets.js           # Generators for Empty, Invalid, & Long (200+ rows) JSON
│   ├── lib/
│   │   ├── parseInput.js            # Safe JSON.parse + top-level schema validation
│   │   ├── normalizers.js           # Date parsing (DD/MM/YYYY -> ISO) & currency -> ₹ Lakhs
│   │   ├── anomalyDetector.js       # Duplicates, unit outliers, missing FYs, inverted dates, revisions
│   │   ├── storyBuilder.js          # Generates the dynamic 1-minute plain-English summary & KPIs
│   │   └── formatters.js            # Indian number formatting (₹11,24.6 L / ₹11.25 Cr), dates, margins
│   ├── components/
│   │   ├── Header.jsx               # Company title, data-note badge, "Test JSON" jump button
│   │   ├── ExecutiveSummary.jsx     # 1-minute narrative + 4 responsive KPI cards
│   │   ├── DataQualityPanel.jsx     # Audit flags grouped by severity (High / Warning / Info)
│   │   ├── FinancialSection.jsx     # Recharts chart + FY 23-24 toggle + normalized summary table
│   │   ├── TimelineSection.jsx      # Year-by-year feed with form filters & pagination for long data
│   │   ├── JsonTester.jsx           # Paste/upload JSON + 1-click edge-case preset buttons
│   │   └── FallbackState.jsx        # Clean error/empty UI when JSON is broken or has 0 filings
│   ├── App.jsx                      # Holds raw JSON state, toggle state, and memoized parsed report
│   ├── main.jsx
│   └── index.css                    # Tailwind imports + tabular-nums utility for aligned numbers
├── index.html
├── package.json
└── vite.config.js
```

**Data flow:** `rawJsonText` $\rightarrow$ `parseInput()` $\rightarrow$ `normalizers` + `anomalyDetector` $\rightarrow$ `storyBuilder()` $\rightarrow$ UI components. When the user flips the **FY 2023-24** toggle, only the chart/table projection updates while the underlying source record remains untouched.

---

### 2. Page Sections & Responsive Layout (375px → Desktop)

Design system: neutral slate background (`slate-50`), crisp white cards with thin borders (`slate-200`), deep charcoal text (`slate-900`), `tabular-nums` on every figure, and semantic accents only for status (emerald for profit/clean, amber for warnings, rose for losses/conflicts).

#### 1. Top Header Bar
* **Left:** Company name (`Tarangini Packaging Private Limited`) and a subtle pill if the JSON includes a `note` field (e.g., *"Sample / Synthetic Data"*)\[filings.json\].
* **Right:** A compact **"Test / Load JSON"** button (scrolls smoothly to the JSON tester) and a filing count badge.

#### 2. The 1-Minute Story (Executive Summary)
* **Plain-English Brief:** A short, 3–4 line dynamically generated overview covering when the company was incorporated, current directors (Meera Joshi & Farah Khan), latest revenue/profit trajectory, capital raised, and a one-line caveat if audit flags exist\[filings.json\].
* **KPI Strip (2×2 grid on 375px mobile, 4 columns on desktop):**
  * **Latest Revenue:** `₹1,124.6 L` (FY 2024-25)\[filings.json\]
  * **Latest Net Profit:** `₹102.3 L` (`9.1%` net margin)\[filings.json\]
  * **Capital & Debt:** `₹46.0 L` equity (`₹1 L` initial + `₹45 L` allotted); `₹120 L` loan *(date conflict)*\[filings.json\]
  * **Data Health:** `18 unique filings · 6 flags` (clicking scrolls to the Audit Panel)

#### 3. Data Quality & Audit Panel
* Positioned right below the summary so a CA or lawyer immediately sees what to trust and what to question.
* **Compact Flag Cards** tagged by severity:
  * **High (Rose):** Suspected 100× unit error in FY 2023-24 (`S1239`), inverted loan repayment date (`S1190` precedes `S1102`)\[filings.json\].
  * **Warning (Amber):** Missing FY 2020-21 accounts, missing Annual Returns for 6 of 9 years\[filings.json\].
  * **Info (Slate/Blue):** Duplicate `S1081` merged (mixed date formats), FY 2021-22 revised (`S1166` superseded by `S1171`), mixed units normalized to ₹ Lakhs\[filings.json\].
* On mobile (`375px`), show the summary count and top flags with a clean **"Show all flags"** accordion so the chart stays easy to reach.

#### 4. Revenue & Profit Trend (Chart + Clean Table)
* **Controls Bar:**
  * **FY 2023-24 Toggle:** Switch between **"As Filed (₹8.91 L)"** (default, source of truth) and **"Assume Crores (₹891.0 L)"**. When switched on, display a subtle banner: *"Projection active: FY 2023-24 scaled ×100 for trend visualization."*
  * Optional **Unit Toggle** (`₹ Lakhs` / `₹ Crores`) for quick CA readability.
* **Recharts Visualization:**
  * Responsive `ComposedChart` (`Bar` for Revenue, `Line` or secondary `Bar` for Net Profit) with a `ReferenceLine` at `y = 0` so loss years (2016-17, 2019-20) read cleanly\[filings.json\].
  * Keep `2020-21` on the X-axis as a visible gap (`null` data point, `connectNulls={false}`) instead of drawing a misleading bridge across a missing year.
  * Custom tooltip showing normalized figure, net margin, filing ID, and original raw unit.
* **Normalized Financial Table (below chart):**
  * Horizontal scroll container on `375px` with sticky first column (`FY`).
  * Inline badges (`Revised`, `Merged`, `Flagged`). Clicking `Revised` on FY 2021-22 expands a muted sub-row showing the original `S1166` filing (`₹402.9 L` / `₹31.5 L`) alongside the delta\[filings.json\].

#### 5. Year-by-Year Timeline
* Chronological (with a **Newest / Oldest** toggle) feed combining all filings—incorporation, share allotments, director changes, loans, annual returns, and accounts.
* **Filter Pills:** `All`, `Accounts`, `Governance (Directors/Returns)`, `Capital & Loans`, `Flagged Only`.
* **Long-Input Handling:** Paginate or use a **"Show 20 more"** button so pasting a 500-record JSON never lags the browser or creates an endless mobile scroll.
* Each card displays the normalized date, form badge, human-readable summary, filing ID, and any inline warning badge (e.g., `Date conflict` on `S1190`)\[filings.json\].

#### 6. JSON Input & Edge-Case Tester
* Dedicated section at the bottom of the page with:
  * **1-Click Preset Chips:** `Default (Tarangini)`, `Empty ([])`, `Invalid JSON`, `Wrong Schema`, and `Long Stress Test (150 filings)`.
  * **Editable JSON Textarea** + **Upload `.json` file** button + **"Apply JSON"** and **"Reset"** actions.
* **Edge-Case UX:**
  * *Invalid JSON:* Shows an inline syntax error with line/message details without crashing the page.
  * *Empty / Missing filings:* Renders a clean empty state explaining that the company metadata loaded (if present) but no filings were found.
  * *Very long JSON:* Automatically caps initial timeline render, warns if truncated in the chart X-axis (or allows scrolling), and keeps the 1-minute summary concise.

---

Does this structure and section flow match what you have in mind, or would you like to tweak anything before we start setting up the project and writing the parsing engine?

## User:

> 12/28/2026 20:29:34

Nice, let's keep the parsing and validation logic separate in src/utils/parseFilings.js.

Please write src/utils/parseFilings.js so it:
- Safely handles empty input, broken/invalid JSON, missing fields, and very long company names or large filing lists without crashing.
- Parses both YYYY-MM-DD and DD/MM/YYYY date formats properly.
- Removes duplicate filings like S1081 while keeping a log of what was removed.
- Converts rupees, lakhs, and crores all into ₹ Lakhs.
- Detects revised filings (S1171 replacing S1166), missing FY 2020-21, missing Annual Returns, the loan chronology issue (S1190 repaid before S1102 was registered), and flags 2023-24 (S1239) as a likely unit error (lakhs instead of crores).

Add short comments explaining why each rule is there.

## Gemini:

> 12/28/2026 20:29:34 · Neon

> **Thinking steps**
>
> **Drafted financial filing parser**
>
> Implemented robust data validation handling for malformed json inputs, missing fields, and unexpected structures to ensure reliable processing of corporate reports.

```javascript
// src/utils/parseFilings.js

const MAX_COMPANY_NAME_LENGTH = 120;
const LARGE_DATASET_THRESHOLD = 200;

/**
 * Normalizes YYYY-MM-DD and DD/MM/YYYY strings into ISO (YYYY-MM-DD).
 * Indian MCA/ROC exports frequently mix ISO and DD/MM/YYYY formats.
 */
function parseDate(rawDate) {
  if (typeof rawDate !== 'string' || !rawDate.trim()) {
    return { iso: null, timestamp: null, wasNonIso: false, raw: rawDate ?? null };
  }

  const trimmed = rawDate.trim();
  let year, month, day;
  let wasNonIso = false;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);

  if (isoMatch) {
    [, year, month, day] = isoMatch.map(Number);
  } else if (dmyMatch) {
    [, day, month, year] = dmyMatch.map(Number);
    wasNonIso = true;
  } else {
    return { iso: null, timestamp: null, wasNonIso: false, raw: trimmed };
  }

  // Validate real calendar date (rejects e.g. 31/02/2020)
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  if (
    dateObj.getUTCFullYear() !== year ||
    dateObj.getUTCMonth() !== month - 1 ||
    dateObj.getUTCDate() !== day
  ) {
    return { iso: null, timestamp: null, wasNonIso, raw: trimmed };
  }

  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { iso, timestamp: dateObj.getTime(), wasNonIso, raw: trimmed };
}

/**
 * Converts rupees, lakhs, or crores into ₹ Lakhs so all years share one scale.
 */
function toLakhs(value, unit = 'rupees') {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  const u = String(unit || 'rupees').trim().toLowerCase();

  if (u === 'rupees' || u === 'inr') return Number((value / 1e5).toFixed(2));
  if (u === 'lakhs' || u === 'lakh') return Number(value.toFixed(2));
  if (u === 'crores' || u === 'crore') return Number((value * 100).toFixed(2));

  return null;
}

/**
 * Parses "2016-17" -> 2016 so financial years can be sorted and checked for gaps.
 */
function parseFYStart(fy) {
  if (typeof fy !== 'string') return null;
  const match = /^(\d{4})-(\d{2,4})$/.exec(fy.trim());
  return match ? Number(match[1]) : null;
}

function formatFY(startYear) {
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

/**
 * Main entry point: accepts raw JSON text or an already-parsed object.
 * Never throws; always returns a structured result the UI can render safely.
 */
export function parseFilings(input) {
  // 1. Guard against empty input
  if (input === null || input === undefined || (typeof input === 'string' && !input.trim())) {
    return {
      ok: false,
      isEmpty: true,
      error: 'No JSON input provided. Paste company filings JSON or load a preset to begin.',
    };
  }

  // 2. Safely parse JSON string
  let rawData;
  if (typeof input === 'string') {
    try {
      rawData = JSON.parse(input);
    } catch (err) {
      return {
        ok: false,
        isEmpty: false,
        error: `Invalid JSON syntax: ${err.message}`,
      };
    }
  } else if (typeof input === 'object') {
    rawData = input;
  } else {
    return {
      ok: false,
      isEmpty: false,
      error: 'Unsupported input type. Expected a JSON string or object.',
    };
  }

  // 3. Validate top-level shape
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    return {
      ok: false,
      isEmpty: false,
      error: 'Expected a JSON object with "company" and "filings" fields.',
    };
  }

  const rawCompany = typeof rawData.company === 'string' && rawData.company.trim()
    ? rawData.company.trim()
    : 'Unnamed Company';

  // Truncate very long company names for layout safety while preserving the full string
  const companyNameTruncated = rawCompany.length > MAX_COMPANY_NAME_LENGTH;
  const company = companyNameTruncated
    ? `${rawCompany.slice(0, MAX_COMPANY_NAME_LENGTH)}…`
    : rawCompany;

  const note = typeof rawData.note === 'string' ? rawData.note.trim() : null;

  if (!Array.isArray(rawData.filings)) {
    return {
      ok: false,
      isEmpty: false,
      company,
      companyFull: rawCompany,
      error: 'Missing or invalid "filings" array in JSON.',
    };
  }

  if (rawData.filings.length === 0) {
    return {
      ok: true,
      isEmpty: true,
      company,
      companyFull: rawCompany,
      note,
      anomalies: [],
      financials: [],
      timeline: [],
      removedDuplicates: [],
      stats: { rawCount: 0, uniqueCount: 0, duplicatesRemoved: 0 },
      summary: null,
    };
  }

  const anomalies = [];
  const removedDuplicates = [];
  const mixedUnitsUsed = new Set();

  if (companyNameTruncated) {
    anomalies.push({
      id: 'long-company-name',
      severity: 'info',
      category: 'Formatting',
      title: 'Long company name truncated in header',
      detail: `Company name is ${rawCompany.length} characters; shortened for display without altering source data.`,
      filingIds: [],
    });
  }

  if (rawData.filings.length > LARGE_DATASET_THRESHOLD) {
    anomalies.push({
      id: 'large-dataset',
      severity: 'info',
      category: 'Scale',
      title: `Large filing dataset (${rawData.filings.length} records)`,
      detail: 'Timeline is paginated automatically to keep scrolling responsive.',
      filingIds: [],
    });
  }

  // 4. Normalize each record safely (skipping non-object garbage entries)
  const normalizedRecords = [];
  let malformedCount = 0;

  rawData.filings.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      malformedCount += 1;
      return;
    }

    const id = item.id ? String(item.id).trim() : `ROW-${index + 1}`;
    const form = item.form ? String(item.form).trim() : 'Unknown Form';
    const parsedDate = parseDate(item.filed);
    const fy = item.financial_year ? String(item.financial_year).trim() : null;

    if (form.toLowerCase() === 'accounts' && item.unit) {
      mixedUnitsUsed.add(String(item.unit).trim().toLowerCase());
    }

    normalizedRecords.push({
      ...item,
      id,
      form,
      financial_year: fy,
      filedIso: parsedDate.iso,
      filedTimestamp: parsedDate.timestamp,
      wasNonIsoDate: parsedDate.wasNonIso,
      rawFiled: parsedDate.raw,
      // Normalized ₹ Lakhs values (null when not applicable)
      revenueLakhs: form.toLowerCase() === 'accounts' ? toLakhs(item.revenue, item.unit) : null,
      profitLakhs: form.toLowerCase() === 'accounts' ? toLakhs(item.profit, item.unit) : null,
      capitalLakhs: item.capital_inr != null ? toLakhs(item.capital_inr, 'rupees') : null,
      raisedLakhs: item.raised_inr != null ? toLakhs(item.raised_inr, 'rupees') : null,
      loanAmountLakhs: item.amount_inr != null ? toLakhs(item.amount_inr, 'rupees') : null,
      flags: [],
      _rawIndex: index,
    });
  });

  if (malformedCount > 0) {
    anomalies.push({
      id: 'malformed-records',
      severity: 'warning',
      category: 'Schema',
      title: `Skipped ${malformedCount} malformed filing record(s)`,
      detail: 'Some entries in the filings array were not valid JSON objects and were ignored.',
      filingIds: [],
    });
  }

  // 5. Deduplicate identical filings (e.g., S1081 appearing with 29/10/2019 and 2019-10-29)
  // Key uses normalized ISO date so date-format variants still match as duplicates.
  const seenMap = new Map();
  const uniqueFilings = [];

  for (const rec of normalizedRecords) {
    const dedupeKey = [
      rec.id,
      rec.form.toLowerCase(),
      rec.filedIso || rec.rawFiled || '',
      rec.financial_year || '',
      rec.revenueLakhs ?? '',
      rec.profitLakhs ?? '',
    ].join('|');

    if (seenMap.has(dedupeKey)) {
      const existing = seenMap.get(dedupeKey);

      // Prefer keeping the ISO-formatted record if the earlier one was DD/MM/YYYY
      if (existing.wasNonIsoDate && !rec.wasNonIsoDate) {
        removedDuplicates.push({
          keptId: rec.id,
          removedRawFiled: existing.rawFiled,
          keptRawFiled: rec.rawFiled,
          form: rec.form,
          financial_year: rec.financial_year,
        });
        const idx = uniqueFilings.indexOf(existing);
        rec.flags.push('Duplicate merged');
        uniqueFilings[idx] = rec;
        seenMap.set(dedupeKey, rec);
      } else {
        removedDuplicates.push({
          keptId: existing.id,
          removedRawFiled: rec.rawFiled,
          keptRawFiled: existing.rawFiled,
          form: rec.form,
          financial_year: rec.financial_year,
        });
        if (!existing.flags.includes('Duplicate merged')) {
          existing.flags.push('Duplicate merged');
        }
      }
    } else {
      seenMap.set(dedupeKey, rec);
      uniqueFilings.push(rec);
    }
  }

  if (removedDuplicates.length > 0) {
    const dupIds = [...new Set(removedDuplicates.map((d) => d.keptId))];
    anomalies.push({
      id: 'duplicates-removed',
      severity: 'info',
      category: 'Duplicates',
      title: `Merged ${removedDuplicates.length} duplicate filing(s) (${dupIds.join(', ')})`,
      detail: removedDuplicates
        .map((d) => `${d.keptId} (${d.form}${d.financial_year ? ` ${d.financial_year}` : ''}) appeared with dates "${d.removedRawFiled}" and "${d.keptRawFiled}".`)
        .join(' '),
      filingIds: dupIds,
    });
  }

  // Flag mixed currency units so CAs know normalization was applied
  if (mixedUnitsUsed.size > 1) {
    anomalies.push({
      id: 'mixed-units',
      severity: 'info',
      category: 'Normalization',
      title: `Mixed financial units normalized to ₹ Lakhs`,
      detail: `Accounts filings used ${[...mixedUnitsUsed].join(', ')}. All figures are converted to ₹ Lakhs for comparison.`,
      filingIds: [],
    });
  }

  // 6. Group Accounts filings by FY and detect Revised / Superseded filings (e.g., S1171 -> S1166)
  const accountsByFY = new Map();
  const annualReturnFYs = new Set();

  for (const rec of uniqueFilings) {
    const formLower = rec.form.toLowerCase();
    if (formLower === 'accounts' && rec.financial_year) {
      if (!accountsByFY.has(rec.financial_year)) {
        accountsByFY.set(rec.financial_year, []);
      }
      accountsByFY.get(rec.financial_year).push(rec);
    } else if (formLower === 'annual return' && rec.financial_year) {
      annualReturnFYs.add(rec.financial_year);
    }
  }

  // Build ordered FY range from earliest to latest Accounts/Annual Return FY
  const allFYStarts = [...accountsByFY.keys(), ...annualReturnFYs]
    .map(parseFYStart)
    .filter((y) => y !== null);

  const minFY = allFYStarts.length ? Math.min(...allFYStarts) : null;
  const maxFY = allFYStarts.length ? Math.max(...allFYStarts) : null;

  const financials = [];
  const missingAccountFYs = [];
  const missingAnnualReturnFYs = [];

  if (minFY !== null && maxFY !== null) {
    for (let y = minFY; y <= maxFY; y += 1) {
      const fy = formatFY(y);
      const fyAccounts = accountsByFY.get(fy) || [];

      if (!annualReturnFYs.has(fy)) {
        missingAnnualReturnFYs.push(fy);
      }

      if (fyAccounts.length === 0) {
        missingAccountFYs.push(fy);
        financials.push({
          financial_year: fy,
          isMissing: true,
          filingId: null,
          revenueLakhs: null,
          profitLakhs: null,
          marginPct: null,
          originalUnit: null,
          superseded: [],
          isLikelyUnitError: false,
          projectedRevenueLakhs: null,
          projectedProfitLakhs: null,
          flags: ['Missing filing'],
        });
        continue;
      }

      // Sort so revised or later-filed accounts take precedence as the active record
      const sorted = [...fyAccounts].sort((a, b) => {
        const aRev = String(a.note || '').toLowerCase().includes('revised') ? 1 : 0;
        const bRev = String(b.note || '').toLowerCase().includes('revised') ? 1 : 0;
        if (aRev !== bRev) return aRev - bRev;
        return (a.filedTimestamp || 0) - (b.filedTimestamp || 0);
      });

      const active = sorted[sorted.length - 1];
      const superseded = sorted.slice(0, -1);

      if (superseded.length > 0) {
        active.flags.push('Revised');
        superseded.forEach((oldRec) => oldRec.flags.push('Superseded'));

        anomalies.push({
          id: `revised-${fy}`,
          severity: 'info',
          category: 'Restatement',
          title: `FY ${fy} Accounts revised (${active.id} supersedes ${superseded.map((s) => s.id).join(', ')})`,
          detail: `Revenue updated from ₹${superseded[0].revenueLakhs} L to ₹${active.revenueLakhs} L; profit from ₹${superseded[0].profitLakhs} L to ₹${active.profitLakhs} L.`,
          filingIds: [active.id, ...superseded.map((s) => s.id)],
        });
      }

      const marginPct =
        active.revenueLakhs && active.revenueLakhs !== 0 && active.profitLakhs !== null
          ? Number(((active.profitLakhs / active.revenueLakhs) * 100).toFixed(1))
          : null;

      financials.push({
        financial_year: fy,
        isMissing: false,
        filingId: active.id,
        filedIso: active.filedIso,
        revenueLakhs: active.revenueLakhs,
        profitLakhs: active.profitLakhs,
        marginPct,
        originalUnit: active.unit || 'unknown',
        rawRevenue: active.revenue,
        rawProfit: active.profit,
        superseded: superseded.map((s) => ({
          filingId: s.id,
          filedIso: s.filedIso,
          revenueLakhs: s.revenueLakhs,
          profitLakhs: s.profitLakhs,
        })),
        isLikelyUnitError: false,
        projectedRevenueLakhs: active.revenueLakhs,
        projectedProfitLakhs: active.profitLakhs,
        flags: [...active.flags],
        _recordRef: active,
      });
    }
  }

  // Flag missing Accounts FYs (e.g., 2020-21)
  if (missingAccountFYs.length > 0) {
    anomalies.push({
      id: 'missing-accounts-fy',
      severity: 'warning',
      category: 'Missing Records',
      title: `Missing Accounts filing for FY ${missingAccountFYs.join(', ')}`,
      detail: 'No financial statements were found for these year(s). Charts leave an explicit gap rather than interpolating.',
      filingIds: [],
    });
  }

  // Flag missing Annual Returns
  if (missingAnnualReturnFYs.length > 0) {
    const totalFYs = maxFY - minFY + 1;
    const presentCount = totalFYs - missingAnnualReturnFYs.length;
    anomalies.push({
      id: 'missing-annual-returns',
      severity: 'warning',
      category: 'Compliance',
      title: `Annual Returns present for only ${presentCount} of ${totalFYs} financial years`,
      detail: `Missing Annual Return filings for FY ${missingAnnualReturnFYs.join(', ')}.`,
      filingIds: [],
    });
  }

  // 7. Detect likely 100× unit error (e.g., S1239 in FY 2023-24 labeled "lakhs" instead of "crores")
  // Rule: if an accounts row is labeled "lakhs" and its revenue is >20× smaller than BOTH
  // its nearest prior and next valid years, flag it as a suspected crores-as-lakhs typo.
  const validFinancials = financials.filter((f) => !f.isMissing && f.revenueLakhs > 0);
  for (let i = 1; i < validFinancials.length - 1; i += 1) {
    const prev = validFinancials[i - 1];
    const curr = validFinancials[i];
    const next = validFinancials[i + 1];

    const isLabeledLakhs = String(curr.originalUnit).toLowerCase().startsWith('lakh');
    const hugeDropFromPrev = prev.revenueLakhs / curr.revenueLakhs >= 20;
    const hugeJumpToNext = next.revenueLakhs / curr.revenueLakhs >= 20;

    if (isLabeledLakhs && hugeDropFromPrev && hugeJumpToNext) {
      curr.isLikelyUnitError = true;
      curr.projectedRevenueLakhs = Number((curr.revenueLakhs * 100).toFixed(2));
      curr.projectedProfitLakhs = curr.profitLakhs !== null
        ? Number((curr.profitLakhs * 100).toFixed(2))
        : null;
      curr.flags.push('Likely unit error');
      curr._recordRef.flags.push('Likely unit error');

      anomalies.push({
        id: `unit-error-${curr.filingId}`,
        severity: 'high',
        category: 'Unit Error',
        title: `Suspected unit mismatch in FY ${curr.financial_year} (${curr.filingId})`,
        detail: `Filed as ₹${curr.revenueLakhs} L (profit ₹${curr.profitLakhs} L), which is ~100× lower than surrounding years. Likely entered in Crores (₹${curr.projectedRevenueLakhs} L / ₹${curr.projectedProfitLakhs} L) and mislabeled as lakhs.`,
        filingIds: [curr.filingId],
      });
    }
  }

  // 8. Detect loan chronology conflicts (e.g., S1190 repaid before S1102 registered)
  const loansRegistered = uniqueFilings.filter((r) => r.form.toLowerCase() === 'loan registered');
  const loansRepaid = uniqueFilings.filter((r) => r.form.toLowerCase() === 'loan repaid');

  for (const repaid of loansRepaid) {
    const match = loansRegistered.find(
      (reg) =>
        (reg.lender || '').toLowerCase() === (repaid.lender || '').toLowerCase() &&
        reg.loanAmountLakhs === repaid.loanAmountLakhs
    );

    if (match && repaid.filedTimestamp && match.filedTimestamp && repaid.filedTimestamp < match.filedTimestamp) {
      repaid.flags.push('Date conflict');
      match.flags.push('Date conflict');

      anomalies.push({
        id: `loan-date-conflict-${repaid.id}`,
        severity: 'high',
        category: 'Chronology',
        title: `Loan repaid before registration (${repaid.id} vs ${match.id})`,
        detail: `${repaid.lender || 'Loan'} repayment of ₹${repaid.loanAmountLakhs} L is dated ${repaid.filedIso}, which is earlier than the loan registration on ${match.filedIso}.`,
        filingIds: [match.id, repaid.id],
      });
    }
  }

  // 9. Sort timeline chronologically (records without valid dates go to the end)
  const timeline = [...uniqueFilings].sort((a, b) => {
    if (a.filedTimestamp === null && b.filedTimestamp === null) return a._rawIndex - b._rawIndex;
    if (a.filedTimestamp === null) return 1;
    if (b.filedTimestamp === null) return -1;
    return a.filedTimestamp - b.filedTimestamp;
  });

  // 10. Build 1-minute executive summary data
  const incorporation = timeline.find((r) => r.form.toLowerCase() === 'incorporation') || null;
  const directors = new Set(Array.isArray(incorporation?.directors) ? incorporation.directors : []);

  for (const rec of timeline) {
    const formLower = rec.form.toLowerCase();
    if (formLower === 'director joined' && rec.name) directors.add(rec.name);
    if (formLower === 'director left' && rec.name) directors.delete(rec.name);
  }

  const totalEquityLakhs = Number(
    timeline
      .reduce((sum, r) => sum + (r.capitalLakhs || 0) + (r.raisedLakhs || 0), 0)
      .toFixed(2)
  );

  const latestAccounts = [...financials].reverse().find((f) => !f.isMissing) || null;
  const hasLoanConflict = anomalies.some((a) => a.category === 'Chronology');

  // Sort anomalies by severity: high -> warning -> info
  const severityOrder = { high: 0, warning: 1, info: 2 };
  anomalies.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // Clean internal helper ref before returning
  const cleanFinancials = financials.map(({ _recordRef, ...rest }) => rest);

  return {
    ok: true,
    isEmpty: false,
    company,
    companyFull: rawCompany,
    note,
    stats: {
      rawCount: rawData.filings.length,
      uniqueCount: uniqueFilings.length,
      duplicatesRemoved: removedDuplicates.length,
      highSeverityCount: anomalies.filter((a) => a.severity === 'high').length,
      totalFlags: anomalies.length,
    },
    summary: {
      incorporationDate: incorporation?.filedIso || null,
      currentDirectors: [...directors],
      latestAccounts,
      totalEquityLakhs,
      totalLoansRegisteredLakhs: Number(
        loansRegistered.reduce((sum, r) => sum + (r.loanAmountLakhs || 0), 0).toFixed(2)
      ),
      hasLoanConflict,
    },
    financials: cleanFinancials,
    timeline,
    anomalies,
    removedDuplicates,
  };
}
```

Ready to build the UI components and wire this up in `App.jsx`?

## User:

> 12/28/2026 20:35:03

Now let's build the UI components connected to parseFilings.js. Make sure it's responsive on both mobile and desktop:

1. Header & 1-Minute Story: Company name, incorporation date, active vs resigned directors, and a quick summary of what happened to the company.
2. Data Quality Issues Panel: An expandable card showing every issue found, its filing ID, severity badge, and how we handled it.
3. Revenue & Profit Chart (Recharts): Normalized in ₹ Lakhs. Leave a visible gap for missing FY 2020-21 (don't connect a straight line across it) and add a toggle button to switch 2023-24 between "As Reported (8.91 L)" and "Estimated Crores (891 L)".
4. Year-by-Year Timeline: Clean vertical timeline combining incorporation, share allotment, director changes, loans (with the date warning), and accounts.
5. Custom JSON Tester: Let the user paste/upload JSON, plus 3 quick test buttons for "Empty", "Invalid JSON", and "Very Long Input" so reviewers can easily see how edge cases are handled.

Give me the complete code for each file clearly labeled so I can set it up in Vite.

## Gemini:

> 12/28/2026 20:35:03 · Neon

> **Thinking steps**
>
> **Built interface components**
>
> Designed modular dashboard components integrating filing datasets and charting libraries to deliver responsive financial summaries and visualization metrics.
>
> **Optimized component architecture**
> Structured the codebase to rely exclusively on Recharts and Tailwind CSS while omitting external icon dependencies to streamline setup and eliminate installation barriers.

Install `recharts` in your Vite project (`npm install recharts`), place your original `filings.json` at `src/data/defaultFilings.json`, and add the files below. Everything uses Tailwind CSS with zero extra icon dependencies so it builds cleanly on Netlify.

---

### 1. `src/data/testPresets.js`

```javascript
// src/data/testPresets.js

export const EMPTY_JSON = JSON.stringify(
  {
    company: 'Empty Holdings Private Limited',
    note: 'Edge-case test: zero filings.',
    filings: [],
  },
  null,
  2
);

export const INVALID_JSON = `{
  "company": "Broken Syntax Pvt Ltd",
  "filings": [
    { "id": "S1001", "form": "Incorporation", "filed": "2020-01-01"
  ]
}`;

export function generateVeryLongJson() {
  const filings = [
    {
      id: 'L1000',
      form: 'Incorporation',
      filed: '2005-04-01',
      financial_year: null,
      directors: ['Ananya Sharma', 'Vikram Mehta'],
      capital_inr: 500000,
    },
  ];

  for (let i = 0; i < 120; i += 1) {
    const year = 2005 + Math.floor(i / 6);
    const fy = `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');

    if (i % 6 === 0) {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Accounts',
        filed: `${year + 1}-10-28`,
        financial_year: fy,
        unit: 'lakhs',
        revenue: Number((50 + i * 12.5).toFixed(1)),
        profit: Number((5 + i * 1.1).toFixed(1)),
      });
    } else if (i % 6 === 1) {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Annual return',
        filed: `${year + 1}-11-25`,
        financial_year: fy,
        shareholders: 2 + Math.floor(i / 18),
      });
    } else {
      filings.push({
        id: `L${1001 + i}`,
        form: 'Share allotment',
        filed: `${year}-${month}-${day}`,
        financial_year: null,
        shares: 1000,
        raised_inr: 250000,
      });
    }
  }

  return JSON.stringify(
    {
      note: 'Stress test with very long company name and 121 filings.',
      company:
        'Sri Venkateswara Industrial & Commercial Packaging Logistics Infrastructure Solutions Enterprises Private Limited (India Division - Unit IV)',
      filings,
    },
    null,
    2
  );
}
```

---

### 2. `src/components/HeaderSummary.jsx`

```jsx
// src/components/HeaderSummary.jsx
import React from 'react';

function formatInrLakhs(val) {
  if (val === null || val === undefined) return '—';
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })} L`;
}

export default function HeaderSummary({ data, onJumpToTester, onJumpToAudit }) {
  const { company, companyFull, note, summary, stats, timeline } = data;

  // Derive resigned directors directly from timeline events
  const resignedDirectors = [
    ...new Set(
      timeline
        .filter((r) => r.form.toLowerCase() === 'director left' && r.name)
        .map((r) => r.name)
        .filter((name) => !summary.currentDirectors.includes(name))
    ),
  ];

  const latest = summary.latestAccounts;

  return (
    <header className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
              Company Story
            </span>
            {note && (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                {note}
              </span>
            )}
          </div>
          <h1
            title={companyFull}
            className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl break-words"
          >
            {company}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Incorporated:{' '}
            <span className="font-medium text-slate-700">
              {summary.incorporationDate || 'Not recorded'}
            </span>{' '}
            · {stats.uniqueCount} unique filings
            {stats.duplicatesRemoved > 0 && ` (${stats.duplicatesRemoved} duplicate merged)`}
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToTester}
          className="self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 transition"
        >
          Test / Load JSON
        </button>
      </div>

      {/* 1-Minute Story Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            1-Minute Story
          </h2>
          {stats.totalFlags > 0 && (
            <button
              type="button"
              onClick={onJumpToAudit}
              className="text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-full transition"
            >
              {stats.totalFlags} data {stats.totalFlags === 1 ? 'flag' : 'flags'} to review ↓
            </button>
          )}
        </div>

        <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
          <strong>{company}</strong>
          {summary.incorporationDate
            ? ` was incorporated on ${summary.incorporationDate}`
            : ' has filings on record'}
          {summary.totalEquityLakhs > 0
            ? ` and has recorded ${formatInrLakhs(summary.totalEquityLakhs)} in total equity capital.`
            : '.'}{' '}
          {latest ? (
            <>
              In its latest reported year (<strong>FY {latest.financial_year}</strong>), revenue
              reached <strong>{formatInrLakhs(latest.revenueLakhs)}</strong> with net profit of{' '}
              <strong>{formatInrLakhs(latest.profitLakhs)}</strong>
              {latest.marginPct !== null ? ` (${latest.marginPct}% margin)` : ''}.
            </>
          ) : (
            'No Accounts filings are present in this dataset.'
          )}{' '}
          {summary.totalLoansRegisteredLakhs > 0 && (
            <>
              A loan of <strong>{formatInrLakhs(summary.totalLoansRegisteredLakhs)}</strong> was
              registered
              {summary.hasLoanConflict
                ? ', though its repayment date conflicts with the registration date.'
                : '.'}
            </>
          )}
        </p>

        {/* Directors Row */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Active Directors ({summary.currentDirectors.length})
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {summary.currentDirectors.length > 0 ? (
                summary.currentDirectors.map((dir) => (
                  <span
                    key={dir}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {dir}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">None listed</span>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Resigned / Past Directors ({resignedDirectors.length})
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {resignedDirectors.length > 0 ? (
                resignedDirectors.map((dir) => (
                  <span
                    key={dir}
                    className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 line-through decoration-slate-400"
                  >
                    {dir}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">None recorded</span>
              )}
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Latest Revenue</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {latest ? formatInrLakhs(latest.revenueLakhs) : '—'}
            </p>
            <p className="text-xs text-slate-400">
              {latest ? `FY ${latest.financial_year}` : 'No accounts'}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Latest Net Profit</p>
            <p
              className={`mt-1 text-lg font-semibold tabular-nums ${
                latest?.profitLakhs < 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {latest ? formatInrLakhs(latest.profitLakhs) : '—'}
            </p>
            <p className="text-xs text-slate-400">
              {latest?.marginPct !== null && latest?.marginPct !== undefined
                ? `${latest.marginPct}% net margin`
                : '—'}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Equity Recorded</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {formatInrLakhs(summary.totalEquityLakhs)}
            </p>
            <p className="text-xs text-slate-400">Initial + allotments</p>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Data Health</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
              {stats.highSeverityCount > 0
                ? `${stats.highSeverityCount} High`
                : `${stats.totalFlags} Notes`}
            </p>
            <p className="text-xs text-slate-400">{stats.totalFlags} total audit flags</p>
          </div>
        </div>
      </section>
    </header>
  );
}
```

---

### 3. `src/components/DataQualityPanel.jsx`

```jsx
// src/components/DataQualityPanel.jsx
import React, { useState } from 'react';

const SEVERITY_STYLES = {
  high: {
    badge: 'bg-rose-100 text-rose-800 ring-rose-200',
    border: 'border-l-rose-500',
    label: 'High',
  },
  warning: {
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
    border: 'border-l-amber-500',
    label: 'Warning',
  },
  info: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    border: 'border-l-slate-400',
    label: 'Info',
  },
};

function getHandlingNote(category) {
  switch (category) {
    case 'Unit Error':
      return 'Kept as-filed by default; added an explicit chart toggle to preview the ×100 Crores estimate.';
    case 'Chronology':
      return 'Flagged on both loan events without altering the original filed dates.';
    case 'Missing Records':
      return 'Left an explicit gap on the chart X-axis and financial table instead of interpolating.';
    case 'Duplicates':
      return 'Merged identical record so charts and counts are not double-counted; logged here.';
    case 'Restatement':
      return 'Used revised filing as primary figure while keeping superseded values inspectable.';
    case 'Normalization':
      return 'Converted all currency figures to ₹ Lakhs; original units remain visible in tooltips.';
    default:
      return 'Surfaced transparently without mutating source records.';
  }
}

export default function DataQualityPanel({ anomalies }) {
  const [expanded, setExpanded] = useState(true);

  if (!anomalies || anomalies.length === 0) {
    return (
      <section
        id="data-quality"
        className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-emerald-800"
      >
        No data quality issues or anomalies detected in this dataset.
      </section>
    );
  }

  const highCount = anomalies.filter((a) => a.severity === 'high').length;
  const warnCount = anomalies.filter((a) => a.severity === 'warning').length;

  return (
    <section
      id="data-quality"
      className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 transition"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Data Quality &amp; Audit Panel
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {anomalies.length} items detected ({highCount} high, {warnCount} warnings) — nothing
            silently hidden or faked.
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
          {expanded ? 'Collapse ▲' : 'Expand ▼'}
        </span>
      </button>

      {expanded && (
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {anomalies.map((item) => {
            const style = SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.info;
            return (
              <div
                key={item.id}
                className={`border-l-4 ${style.border} px-5 py-3.5 space-y-1.5`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${style.badge}`}
                  >
                    {style.label}
                  </span>
                  <span className="text-xs font-medium text-slate-500">{item.category}</span>
                  {item.filingIds?.length > 0 && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                      {item.filingIds.join(', ')}
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">How we handled it:</span>{' '}
                  {getHandlingNote(item.category)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
```

---

### 4. `src/components/FinancialChart.jsx`

```jsx
// src/components/FinancialChart.jsx
import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';

function CustomTooltip({ active, payload, label, useEstimatedCrores }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;

  if (row?.isMissing) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
        <p className="font-semibold text-slate-900">FY {label}</p>
        <p className="mt-1 text-amber-700">No Accounts filing recorded for this year.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md space-y-1">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold text-slate-900">FY {label}</p>
        <span className="font-mono text-slate-400">{row.filingId}</span>
      </div>
      <p className="text-slate-700 tabular-nums">
        Revenue: <strong>₹{row.displayRevenue} L</strong>
      </p>
      <p className="text-slate-700 tabular-nums">
        Net Profit:{' '}
        <strong className={row.displayProfit < 0 ? 'text-rose-600' : 'text-emerald-700'}>
          ₹{row.displayProfit} L
        </strong>
      </p>
      {row.marginPct !== null && (
        <p className="text-slate-500 tabular-nums">Net Margin: {row.marginPct}%</p>
      )}
      <p className="text-slate-400">
        Filed as: {row.rawRevenue} / {row.rawProfit} ({row.originalUnit})
      </p>
      {row.isLikelyUnitError && (
        <p className="pt-1 font-medium text-rose-700">
          {useEstimatedCrores
            ? 'Showing ×100 Crores estimate (as-filed was ₹8.91 L)'
            : 'Flagged: likely entered in Crores instead of Lakhs'}
        </p>
      )}
    </div>
  );
}

export default function FinancialChart({ financials }) {
  const [useEstimatedCrores, setUseEstimatedCrores] = useState(false);

  if (!financials || financials.length === 0) {
    return null;
  }

  const hasUnitErrorRow = financials.some((f) => f.isLikelyUnitError);

  const chartData = financials.map((f) => {
    const rev =
      f.isLikelyUnitError && useEstimatedCrores ? f.projectedRevenueLakhs : f.revenueLakhs;
    const prof =
      f.isLikelyUnitError && useEstimatedCrores ? f.projectedProfitLakhs : f.profitLakhs;

    return {
      ...f,
      displayRevenue: f.isMissing ? null : rev,
      displayProfit: f.isMissing ? null : prof,
    };
  });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      {/* Header & FY 2023-24 Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Revenue &amp; Net Profit (₹ Lakhs)
          </h2>
          <p className="text-xs text-slate-500">
            All units normalized to ₹ Lakhs. Missing years appear as explicit gaps.
          </p>
        </div>

        {hasUnitErrorRow && (
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 self-start">
            <button
              type="button"
              onClick={() => setUseEstimatedCrores(false)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                !useEstimatedCrores
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2023-24: As Reported (8.91 L)
            </button>
            <button
              type="button"
              onClick={() => setUseEstimatedCrores(true)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                useEstimatedCrores
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Estimated Crores (891 L)
            </button>
          </div>
        )}
      </div>

      {useEstimatedCrores && hasUnitErrorRow && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
          <strong>Estimate active:</strong> FY 2023-24 (<code>S1239</code>) is scaled ×100 to
          preview the likely Crores value. Source filing remains ₹8.91 L.
        </div>
      )}

      {/* Recharts Visualization */}
      <div className="h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="financial_year"
              tick={{ fontSize: 11, fill: '#475569' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#475569' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `₹${v}L`}
            />
            <Tooltip content={<CustomTooltip useEstimatedCrores={useEstimatedCrores} />} />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <ReferenceLine y={0} stroke="#94a3b8" />
            <Bar
              dataKey="displayRevenue"
              name="Revenue (₹ L)"
              fill="#0f172a"
              radius={[4, 4, 0, 0]}
              maxBarSize={42}
            />
            <Line
              type="monotone"
              dataKey="displayProfit"
              name="Net Profit (₹ L)"
              stroke="#059669"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#059669' }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Normalized Summary Table */}
      <div className="overflow-x-auto border-t border-slate-100 pt-4">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3 font-medium">FY</th>
              <th className="py-2 px-3 font-medium">ID</th>
              <th className="py-2 px-3 font-medium text-right">Revenue (₹ L)</th>
              <th className="py-2 px-3 font-medium text-right">Profit (₹ L)</th>
              <th className="py-2 px-3 font-medium text-right">Margin</th>
              <th className="py-2 pl-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {chartData.map((row) => (
              <tr key={row.financial_year} className={row.isMissing ? 'bg-amber-50/40' : ''}>
                <td className="py-2.5 pr-3 font-medium text-slate-900">{row.financial_year}</td>
                <td className="py-2.5 px-3 font-mono text-slate-500">{row.filingId || '—'}</td>
                <td className="py-2.5 px-3 text-right tabular-nums text-slate-900">
                  {row.isMissing ? (
                    <span className="italic text-amber-700">Missing</span>
                  ) : (
                    row.displayRevenue?.toLocaleString('en-IN')
                  )}
                </td>
                <td
                  className={`py-2.5 px-3 text-right tabular-nums font-medium ${
                    row.displayProfit < 0 ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {row.isMissing ? '—' : row.displayProfit?.toLocaleString('en-IN')}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                  {row.marginPct !== null ? `${row.marginPct}%` : '—'}
                </td>
                <td className="py-2.5 pl-3">
                  <div className="flex flex-wrap gap-1">
                    {row.flags.length === 0 ? (
                      <span className="text-slate-400">Clean</span>
                    ) : (
                      row.flags.map((flag) => (
                        <span
                          key={flag}
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            flag.includes('error') || flag.includes('Missing')
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {flag}
                        </span>
                      ))
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
```

---

### 5. `src/components/Timeline.jsx`

```jsx
// src/components/Timeline.jsx
import React, { useState } from 'react';

const PAGE_SIZE = 25;

function describeFiling(item) {
  const form = item.form.toLowerCase();
  if (form === 'incorporation') {
    const dirs = Array.isArray(item.directors) ? item.directors.join(', ') : '—';
    return `Company incorporated with ₹${item.capitalLakhs ?? 0} L capital. First directors: ${dirs}.`;
  }
  if (form === 'accounts') {
    return `FY ${item.financial_year} financial statements: Revenue ₹${item.revenueLakhs} L, Net Profit ₹${item.profitLakhs} L (filed in ${item.unit || 'unknown'}).`;
  }
  if (form === 'annual return') {
    return `FY ${item.financial_year} Annual Return filed (${item.shareholders ?? '—'} shareholders).`;
  }
  if (form === 'share allotment') {
    return `Allotted ${item.shares?.toLocaleString('en-IN') ?? '—'} shares, raising ₹${item.raisedLakhs ?? 0} L.`;
  }
  if (form === 'director joined') {
    return `${item.name || 'Director'} appointed to the board.`;
  }
  if (form === 'director left') {
    return `${item.name || 'Director'} resigned from the board.`;
  }
  if (form === 'loan registered') {
    return `Loan of ₹${item.loanAmountLakhs ?? 0} L registered with ${item.lender || 'lender'}.`;
  }
  if (form === 'loan repaid') {
    return `Loan repayment of ₹${item.loanAmountLakhs ?? 0} L recorded for ${item.lender || 'lender'}.`;
  }
  return `${item.form} filing recorded.`;
}

export default function Timeline({ timeline }) {
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (!timeline || timeline.length === 0) return null;

  const filtered = timeline.filter((item) => {
    const form = item.form.toLowerCase();
    if (filter === 'all') return true;
    if (filter === 'accounts') return form === 'accounts';
    if (filter === 'governance') {
      return ['incorporation', 'director joined', 'director left', 'annual return'].includes(form);
    }
    if (filter === 'capital') {
      return ['share allotment', 'loan registered', 'loan repaid'].includes(form);
    }
    if (filter === 'flagged') return item.flags && item.flags.length > 0;
    return true;
  });

  const shown = filtered.slice(0, visibleCount);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Year-by-Year Timeline</h2>
          <p className="text-xs text-slate-500">
            Chronological record of all {filtered.length} matching filings.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', 'All'],
            ['accounts', 'Accounts'],
            ['governance', 'Directors & Returns'],
            ['capital', 'Capital & Loans'],
            ['flagged', 'Flagged'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ol className="relative ml-2 border-l border-slate-200 space-y-5 pl-5">
        {shown.map((item, idx) => {
          const hasWarning = item.flags?.some(
            (f) => f.includes('conflict') || f.includes('error')
          );

          return (
            <li key={`${item.id}-${idx}`} className="relative">
              <span
                className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                  hasWarning ? 'bg-rose-500' : 'bg-slate-400'
                }`}
              />

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-slate-900">
                  {item.filedIso || item.rawFiled || 'Unknown date'}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {item.form}
                </span>
                <span className="font-mono text-slate-400">{item.id}</span>
                {item.flags?.map((flag) => (
                  <span
                    key={flag}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      flag.includes('conflict') || flag.includes('error')
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {flag}
                  </span>
                ))}
              </div>

              <p className="mt-1 text-sm text-slate-700">{describeFiling(item)}</p>
            </li>
          );
        })}
      </ol>

      {filtered.length > visibleCount && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Show more ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
```

---

### 6. `src/components/JsonTester.jsx`

```jsx
// src/components/JsonTester.jsx
import React, { useState, useEffect } from 'react';
import { EMPTY_JSON, INVALID_JSON, generateVeryLongJson } from '../data/testPresets';

export default function JsonTester({ rawJson, onApply, onResetDefault }) {
  const [draft, setDraft] = useState(rawJson);

  useEffect(() => {
    setDraft(rawJson);
  }, [rawJson]);

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setDraft(text);
      onApply(text);
    };
    reader.readAsText(file);
  }

  return (
    <section
      id="json-tester"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Custom JSON &amp; Edge-Case Tester</h2>
          <p className="text-xs text-slate-500">
            Paste any filings JSON, upload a file, or click a preset to test error and scale handling.
          </p>
        </div>

        <label className="cursor-pointer self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Upload .json
          <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      {/* Quick Edge-Case Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onResetDefault}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          Reset to Default
        </button>
        <button
          type="button"
          onClick={() => onApply(EMPTY_JSON)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Test: Empty
        </button>
        <button
          type="button"
          onClick={() => onApply(INVALID_JSON)}
          className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
        >
          Test: Invalid JSON
        </button>
        <button
          type="button"
          onClick={() => onApply(generateVeryLongJson())}
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
        >
          Test: Very Long Input (121 filings)
        </button>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={8}
        spellCheck={false}
        placeholder="Paste company filings JSON here..."
        className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onApply(draft)}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
        >
          Apply JSON
        </button>
      </div>
    </section>
  );
}
```

---

### 7. `src/App.jsx`

```jsx
// src/App.jsx
import React, { useMemo, useState } from 'react';
import defaultFilings from './data/defaultFilings.json';
import { parseFilings } from './utils/parseFilings';
import HeaderSummary from './components/HeaderSummary';
import DataQualityPanel from './components/DataQualityPanel';
import FinancialChart from './components/FinancialChart';
import Timeline from './components/Timeline';
import JsonTester from './components/JsonTester';

const DEFAULT_JSON_TEXT = JSON.stringify(defaultFilings, null, 2);

export default function App() {
  const [rawJson, setRawJson] = useState(DEFAULT_JSON_TEXT);

  const parsed = useMemo(() => parseFilings(rawJson), [rawJson]);

  function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
        {/* Error State */}
        {!parsed.ok && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 space-y-3">
            <h1 className="text-lg font-semibold text-rose-900">Could not parse filings JSON</h1>
            <p className="font-mono text-xs text-rose-800 break-words">{parsed.error}</p>
            <button
              type="button"
              onClick={() => setRawJson(DEFAULT_JSON_TEXT)}
              className="rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-800"
            >
              Restore Default Sample
            </button>
          </div>
        )}

        {/* Empty Filings State */}
        {parsed.ok && parsed.isEmpty && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-xs">
            <h1 className="text-xl font-bold text-slate-900">{parsed.company}</h1>
            <p className="text-sm text-slate-500">
              Valid JSON loaded, but the <code>filings</code> array is empty. Nothing to chart yet.
            </p>
            <button
              type="button"
              onClick={() => setRawJson(DEFAULT_JSON_TEXT)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Load Default Company
            </button>
          </div>
        )}

        {/* Main Company Story */}
        {parsed.ok && !parsed.isEmpty && (
          <>
            <HeaderSummary
              data={parsed}
              onJumpToTester={() => scrollToId('json-tester')}
              onJumpToAudit={() => scrollToId('data-quality')}
            />
            <DataQualityPanel anomalies={parsed.anomalies} />
            <FinancialChart financials={parsed.financials} />
            <Timeline timeline={parsed.timeline} />
          </>
        )}

        {/* Always-available JSON Tester */}
        <JsonTester
          rawJson={rawJson}
          onApply={(text) => setRawJson(text)}
          onResetDefault={() => setRawJson(DEFAULT_JSON_TEXT)}
        />
      </main>
    </div>
  );
}
```

Once you drop these in and run `npm run dev`, test the **2023-24 toggle**, the **Empty / Invalid / Very Long** buttons, and check the layout at `375px` in Chrome DevTools. Let me know if you hit any Tailwind or Vite setup issues!

## User:

> 12/28/2026 20:43:37

- [image_e3d4d0.png](https://lh3.googleusercontent.com/gg/AATV_T4wxHjkTfzqEcmqh1gFaIg_qhK-4f3YESfGmCb24xKsbJKox1Qk5_L6x1VXI-T9TNJ3gPm5_wGKMo-02MHglsxXWdi6LnS4O3NY3oMkGb35D4anAeeKIeHp9gc_gm_7bG_JEaaPZ9lHzAy92za9SbhNzb5T6_Fk7QmNVDVhRAm52JIzjmjB5jvmHBw4d-QSI8IXb_lYK6N5qa9yGUXJmO7ID1mD2v49h0o8fy_LRhnudmgjMey3xio0NPJMVLtB4jA7Tj5MRH-VdnoshUf9Ag5yXYu_OhuS5A) (image/png)

## Gemini:

> 12/28/2026 20:43:37 · Neon

> **Thinking steps**
>
> **Resolved import path error**
>
> Identified the missing data file causing the bundling failure and determined the necessary file creation to satisfy the import dependency in App.jsx.

Vite can't find `defaultFilings.json` inside `src/data/`\[image\_e3d4d0.png\].

Pick whichever is faster:

1. **Create/rename the file:** Make sure your original `filings.json` is saved at:
   ```text
   K:\filesure-company-story\src\data\defaultFilings.json
   ```
2. **Or update the import:** If you already placed it in `src/data/` as `filings.json`, change line 3 of `src/App.jsx` to:
   ```jsx
   import defaultFilings from "./data/filings.json";
   ```

Once the path matches, Vite will automatically reload the page.

## User:

> 12/28/2026 21:09:43

No there is no issue it runs smoothly both desktop and mobile view

## Gemini:

> 12/28/2026 21:09:43 · Neon

Awesome, glad it's running smoothly on both views!

Before you submit it to FileSure, here are two quick finishing touches that usually make take-home projects stand out:

1. **Deploy to Netlify:** Run `npm run build` and either drag-and-drop the `dist/` folder onto Netlify Drop or connect your GitHub repo so reviewers can test the live link immediately.
2. **Add a concise `README.md`:** Briefly list the 8 data issues you caught (duplicate `S1081`, suspected `S1239` unit error, `S1190` loan date conflict, missing FY 2020-21, etc.) and explain *why* you chose to flag them transparently rather than silently mutating the source data.

Would you like me to draft a clean `README.md` for the repo or help with Netlify deployment?

Powered by Gemini Exporter (https://www.ai-chat-exporter.com)
