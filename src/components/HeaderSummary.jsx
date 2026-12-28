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