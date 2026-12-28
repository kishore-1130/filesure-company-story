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