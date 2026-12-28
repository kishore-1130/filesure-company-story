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