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