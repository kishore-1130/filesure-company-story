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