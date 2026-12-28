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